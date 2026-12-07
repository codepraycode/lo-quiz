// Plays a whole game against a running console with many simulated phones (spec §8).
// Run it with `bun run load-test`, which starts a console of its own to play against.
//
// It measures how well the laptop copes, with every phone on the same machine. It can't
// measure the hall's Wi-Fi: for that, see M2-13 in docs/milestones.md.

import { PROTOCOL_VERSION, playerStateSchema, tvStateSchema } from "@lo-quiz/shared";
import { io as connect, type Socket } from "socket.io-client";

/** A question must reach the phones within this long of reaching the TV (spec §8). */
export const APPEAR_LIMIT_MS = 500;
/** Phones answer at random moments in this window, as a room of students would. */
const ANSWER_SPREAD_MS = 1500;
const GET_READY_S = 1;
const WAIT_MS = 30_000;

const HOST_PIN = "1234";

export type Options = {
    /** Where the console is, such as http://localhost:4799. */
    url: string;
    phones: number;
    /** The exercise file in the console's exercises folder. */
    file: string;
    /** For tests, which can't wait as long as a room would. */
    answerSpreadMs?: number;
    getReadyS?: number;
    log?: (line: string) => void;
};

/** The middle, and the slowest, of some times in milliseconds. */
export type Spread = { count: number; median: number; p95: number; slowest: number };

export function percentile(sorted: readonly number[], fraction: number): number {
    if (sorted.length === 0) return 0;
    const rank = Math.ceil(fraction * sorted.length) - 1;
    return sorted[Math.min(Math.max(rank, 0), sorted.length - 1)] ?? 0;
}

export function spread(times: readonly number[]): Spread {
    const sorted = [...times].sort((a, b) => a - b);
    return {
        count: sorted.length,
        median: percentile(sorted, 0.5),
        p95: percentile(sorted, 0.95),
        slowest: sorted.at(-1) ?? 0,
    };
}

export type QuestionReport = {
    number: number;
    /** How far apart in time the TV and each phone were told the question had opened. */
    appeared: Spread;
    /** How long the console took to accept each answer. */
    answered: Spread;
    answersSent: number;
    answersAccepted: number;
    /** How many answers the TV counted when the question closed. */
    counted: number;
    phonesTold: number;
    phonesClosed: number;
};

export type LoadReport = {
    phones: number;
    registered: number;
    registering: Spread;
    questions: QuestionReport[];
    phonesAtTheEnd: number;
    /** What went wrong, in plain words. Empty means it passed. */
    problems: string[];
};

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const elapsed = () => performance.now();

async function until(done: () => boolean, what: string, timeoutMs = WAIT_MS): Promise<void> {
    const started = elapsed();
    while (!done()) {
        if (elapsed() - started > timeoutMs) throw new Error(`Gave up waiting for ${what}.`);
        await sleep(10);
    }
}

function open(url: string, namespace: string, auth: object = {}): Socket {
    return connect(`${url}${namespace}`, {
        auth: { v: PROTOCOL_VERSION, ...auth },
        reconnection: false,
        forceNew: true,
        transports: ["websocket"],
    });
}

const connected = (socket: Socket) =>
    new Promise<void>((resolve, reject) => {
        socket.once("connect", () => resolve());
        socket.once("connect_error", (error) => reject(new Error(error.message)));
    });

async function ask(socket: Socket, event: string, payload: object = {}) {
    return (await socket.timeout(10_000).emitWithAck(event, payload)) as {
        ok: boolean;
        code?: string;
        [key: string]: unknown;
    };
}

/** Letters only, as names must be, and different for each phone. */
const nameOf = (n: number) => {
    let letters = "";
    for (let rest = n; rest >= 0; rest = Math.floor(rest / 26) - 1) {
        letters = String.fromCharCode(97 + (rest % 26)) + letters;
    }
    return `Load Tester ${letters.toUpperCase()}`;
};
/** Fake numbers that are valid Nigerian mobiles: 0803 then seven digits. */
const phoneOf = (n: number) => `0803${String(n + 1).padStart(7, "0")}`;

type Phone = {
    socket: Socket;
    /** Question index → when this phone was told it had opened. */
    openedAt: Map<number, number>;
    closed: Set<number>;
    screen: string;
    invalid: number;
};

export async function runLoadTest({
    url,
    phones: count,
    file,
    answerSpreadMs = ANSWER_SPREAD_MS,
    getReadyS = GET_READY_S,
    log = () => {},
}: Options) {
    const problems: string[] = [];
    const sockets: Socket[] = [];
    const track = (socket: Socket) => {
        sockets.push(socket);
        return socket;
    };

    try {
        // The dashboard on this computer may connect without the PIN, only to set one.
        const host = track(open(url, "/host"));
        await connected(host);
        const pin = await ask(host, "host:setPin", { pin: HOST_PIN });
        if (!pin.ok) throw new Error(`The PIN wasn't accepted (${pin.code}).`);

        // Group count 10 gives every group about count / 10 members.
        const opened = await ask(host, "host:openLobby", {
            file,
            downloaded: false,
            settings: { groupCount: 10, advanceMode: "manual", getReadyS },
        });
        if (!opened.ok) throw new Error(`The lobby wouldn't open (${opened.code}).`);

        const tv = track(open(url, "/screen"));
        const tvOpened = new Map<number, number>();
        const tvClosed = new Map<number, { counted: number }>();
        let tvScreen = "";
        let tvTotal = 0;
        tv.on("state", (raw) => {
            const state = tvStateSchema.safeParse(raw);
            if (!state.success) return void problems.push("The TV was sent a state it can't read.");
            tvScreen = state.data.screen;
            if (state.data.screen === "question_open") {
                tvTotal = state.data.total;
                // Sent again as each answer is counted: only the first time is when it opened.
                if (!tvOpened.has(state.data.index)) tvOpened.set(state.data.index, elapsed());
            }
            if (state.data.screen === "question_closed") {
                const counted = state.data.distribution.reduce((sum, n) => sum + n, 0);
                tvClosed.set(state.data.index, { counted });
            }
        });
        await connected(tv);

        // Every phone at once: the worst a room can do at the start.
        const accepted = new Map<number, { sent: number; ok: number; times: number[] }>();
        const entry = (index: number) => {
            const found = accepted.get(index) ?? { sent: 0, ok: 0, times: [] };
            accepted.set(index, found);
            return found;
        };
        const crowd: Phone[] = Array.from({ length: count }, () => {
            const socket = track(open(url, "/play"));
            return { socket, openedAt: new Map(), closed: new Set(), screen: "", invalid: 0 };
        });
        const answering: Promise<void>[] = [];

        for (const phone of crowd) {
            phone.socket.on("state", (raw) => {
                const state = playerStateSchema.safeParse(raw);
                if (!state.success) {
                    phone.invalid++;
                    return;
                }
                phone.screen = state.data.screen;
                if (state.data.screen === "question_closed") phone.closed.add(state.data.index);
                if (state.data.screen !== "question_open") return;

                const { index, options, you } = state.data;
                // The same question can be sent again; a student answers it once.
                if (phone.openedAt.has(index)) return;
                phone.openedAt.set(index, elapsed());
                if (!you.canAnswer) return;
                answering.push(
                    (async () => {
                        await sleep(Math.random() * answerSpreadMs);
                        const option = Math.floor(Math.random() * options.length);
                        const sentAt = elapsed();
                        entry(index).sent++;
                        const reply = await ask(phone.socket, "answer:submit", {
                            questionIndex: index,
                            option,
                        }).catch(() => ({ ok: false }));
                        if (reply.ok) {
                            entry(index).ok++;
                            entry(index).times.push(elapsed() - sentAt);
                        }
                    })(),
                );
            });
        }
        await Promise.all(crowd.map((phone) => connected(phone.socket)));

        log(`Joining with ${count} phones at once…`);
        const registerTimes: number[] = [];
        let registered = 0;
        await Promise.all(
            crowd.map(async (phone, n) => {
                const sentAt = elapsed();
                const reply = await ask(phone.socket, "player:register", {
                    fullName: nameOf(n),
                    phone: phoneOf(n),
                }).catch(() => ({ ok: false, code: "no_reply" }));
                if (reply.ok) {
                    registered++;
                    registerTimes.push(elapsed() - sentAt);
                } else if (problems.length < 5) {
                    problems.push(`A phone couldn't join (${reply.code}).`);
                }
            }),
        );
        if (registered < count) problems.push(`Only ${registered} of ${count} phones joined.`);
        if (registered === 0) throw new Error("No phone could join.");

        log("Playing the game…");
        const started = await ask(host, "host:start");
        if (!started.ok) throw new Error(`The game wouldn't start (${started.code}).`);

        const questions: QuestionReport[] = [];
        // The total is known once the first question opens.
        for (let index = 0; ; index++) {
            await until(() => tvClosed.has(index), `question ${index + 1} to close`);
            await until(
                () => crowd.every((phone) => phone.closed.has(index)),
                `every phone to see question ${index + 1} close`,
                10_000,
            ).catch((error) => problems.push(error.message));
            await Promise.all(answering);

            const at = tvOpened.get(index) ?? 0;
            const told = crowd.flatMap((phone) => phone.openedAt.get(index) ?? []);
            const found = entry(index);
            questions.push({
                number: index + 1,
                appeared: spread(told.map((time) => Math.abs(time - at))),
                answered: spread(found.times),
                answersSent: found.sent,
                answersAccepted: found.ok,
                counted: tvClosed.get(index)?.counted ?? 0,
                phonesTold: told.length,
                phonesClosed: crowd.filter((phone) => phone.closed.has(index)).length,
            });

            // After the last question, "next" ends the game.
            const next = await ask(host, "host:next");
            if (!next.ok) throw new Error(`The game wouldn't go on (${next.code}).`);
            if (index + 1 === tvTotal) break;
        }

        await until(() => tvScreen === "ended", "the game to end");
        await until(
            () => crowd.every((phone) => phone.screen === "ended"),
            "every phone to see the end",
            10_000,
        ).catch((error) => problems.push(error.message));

        const report: LoadReport = {
            phones: count,
            registered,
            registering: spread(registerTimes),
            questions,
            phonesAtTheEnd: crowd.filter((phone) => phone.screen === "ended").length,
            problems,
        };
        problems.push(...judge(report));
        if (crowd.some((phone) => phone.invalid > 0)) {
            problems.push("A phone was sent a state it can't read.");
        }
        return report;
    } finally {
        for (const socket of sockets) socket.close();
    }
}

/** What is wrong with a finished game, against the targets in spec §8. */
export function judge(report: LoadReport): string[] {
    const problems: string[] = [];
    for (const q of report.questions) {
        const name = `Question ${q.number}`;
        if (q.phonesTold < report.registered) {
            problems.push(`${name} reached only ${q.phonesTold} of ${report.registered} phones.`);
        } else if (q.appeared.slowest > APPEAR_LIMIT_MS) {
            const apart = `${Math.round(q.appeared.slowest)} ms apart`;
            problems.push(
                `${name} reached a phone and the TV ${apart}. The target is ${APPEAR_LIMIT_MS} ms.`,
            );
        }
        if (q.answersAccepted < q.answersSent) {
            problems.push(`${name}: ${q.answersSent - q.answersAccepted} answers were refused.`);
        }
        if (q.counted !== q.answersAccepted) {
            problems.push(
                `${name}: the TV counted ${q.counted}, not ${q.answersAccepted} answers.`,
            );
        }
    }
    if (report.phonesAtTheEnd < report.registered) {
        problems.push(`Only ${report.phonesAtTheEnd} phones saw the game end.`);
    }
    return problems;
}

const ms = (value: number) => `${Math.round(value)} ms`;

/** The result, as lines for the host to read. */
export function describe(report: LoadReport): string[] {
    const lines = [
        `Joined: ${report.registered} of ${report.phones} phones (median ${ms(report.registering.median)}, slowest ${ms(report.registering.slowest)})`,
    ];
    for (const q of report.questions) {
        lines.push(
            `Question ${q.number}: reached ${q.phonesTold} phones, never more than ${ms(q.appeared.slowest)} from the TV (95% within ${ms(q.appeared.p95)}); ` +
                `${q.answersAccepted} answers accepted, slowest ${ms(q.answered.slowest)}`,
        );
    }
    lines.push(`The end: ${report.phonesAtTheEnd} phones saw the podium`);
    return lines;
}

if (import.meta.main) {
    const [phones = "150", file = "sample-exercise.json"] = process.argv.slice(2);
    const url = process.env.LOQUIZ_URL ?? "http://localhost:4799";
    const count = Number(phones);
    if (!Number.isInteger(count) || count < 1 || count > 1000) {
        console.error("Say how many phones, from 1 to 1000. For example: bun run load-test 150");
        process.exit(2);
    }

    // The console may still be starting.
    const waitStarted = elapsed();
    for (;;) {
        const up = await fetch(`${url}/health`)
            .then((response) => response.ok)
            .catch(() => false);
        if (up) break;
        if (elapsed() - waitStarted > 20_000) {
            console.error(`No Lo! Quiz console answered at ${url}.`);
            process.exit(2);
        }
        await sleep(250);
    }

    console.log(`Load test: ${count} simulated phones and a TV, playing ${file}`);
    try {
        const report = await runLoadTest({ url, phones: count, file, log: console.log });
        for (const line of describe(report)) console.log(line);
        if (report.problems.length > 0) {
            console.error("\nFAILED");
            for (const problem of report.problems) console.error(`- ${problem}`);
            process.exit(1);
        }
        console.log(
            `\nPASSED: every question reached every phone within ${APPEAR_LIMIT_MS} ms of the TV.`,
        );
    } catch (error) {
        console.error(`\nFAILED: ${error instanceof Error ? error.message : error}`);
        process.exit(1);
    }
}
