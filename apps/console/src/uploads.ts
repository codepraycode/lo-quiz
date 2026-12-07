// Gets finished games to the cloud (spec §5.4). Records wait on this laptop until the cloud
// says it has them, then the laptop's copy is deleted (spec §7.2). Nothing is sent while a game
// is under way.

import { existsSync } from "node:fs";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { type ResultsReply, resultsResponseSchema } from "@lo-quiz/shared";
import type { Cloud } from "./cloud";
import type { Game } from "./game";
import { resultsRecord } from "./results-record";
import { retryDelayMs } from "./retry-delay";
import type { OldGames, Submissions } from "./store";

/** Answers that sending the same record again won't change. */
const REFUSALS = new Set([
    "inconsistent_results",
    "invalid_payload",
    "not_available",
    "device_revoked",
]);

const BETWEEN_GAMES = new Set(["idle", "loaded", "ended", "submitted"]);

type Options = {
    game: Game;
    cloud: Cloud;
    store: Submissions;
    oldGames: OldGames;
    /** Only games from downloaded exercises exist in the cloud. */
    isDownloaded: (exerciseId: string) => boolean;
    resultsDir: string;
    consoleVersion: string;
    /** Runs `fn` after `ms`. Returns a way to cancel it. */
    schedule?: (fn: () => void, ms: number) => () => void;
};

function later(fn: () => void, ms: number) {
    const timer = setTimeout(fn, ms);
    // A waiting retry mustn't keep the program running.
    timer.unref();
    return () => clearTimeout(timer);
}

export function createUploads({
    game,
    cloud,
    store,
    oldGames,
    isDownloaded,
    resultsDir,
    consoleVersion,
    schedule = later,
}: Options) {
    let sending: Promise<void> | null = null;
    let cancelRetry: (() => void) | undefined;
    let wasBetweenGames = false;

    const betweenGames = () => BETWEEN_GAMES.has(game.state().phase);

    function received(sessionId: string) {
        const state = game.state();
        if (state.phase === "ended" && state.sessionId === sessionId) {
            game.apply({ type: "results_received" });
        }
        oldGames.forget(sessionId);
        // Last, so a stop in between only means sending it once more.
        store.remove(sessionId);
    }

    async function sendAll() {
        cancelRetry?.();
        const tried = new Set<string>();
        while (betweenGames()) {
            const next = store.list().find((s) => !s.refused && !tried.has(s.sessionId));
            if (!next) return;
            tried.add(next.sessionId);

            const reply = await cloud.post(
                `/api/console/sessions/${next.sessionId}/results`,
                next.record,
            );
            if (reply.ok && resultsResponseSchema.safeParse(reply.data).success) {
                received(next.sessionId);
                continue;
            }
            const problem = reply.ok ? "The cloud's answer wasn't understood." : reply.problem;
            const refused = !reply.ok && reply.code !== null && REFUSALS.has(reply.code);
            store.failed(next.sessionId, problem, refused);
            if (!refused) {
                // The others would most likely fail the same way, so wait for all of them.
                cancelRetry = schedule(() => void send(), retryDelayMs(next.attempts + 1));
                return;
            }
        }
    }

    /** One at a time: a second caller waits for the first. */
    function send(): Promise<void> {
        sending ??= sendAll()
            .catch((error) => console.error("Sending results failed:", error))
            .finally(() => {
                sending = null;
            });
        return sending;
    }

    /** Puts the finished game in the queue, if it belongs there and isn't already. */
    function queue(): boolean {
        const state = game.state();
        if (state.phase !== "ended") return false;
        const { exercise, sessionId } = state;
        if (!isDownloaded(exercise.exercise.id)) return false;
        if (store.list().some((s) => s.sessionId === sessionId)) return false;
        const record = resultsRecord(state, { consoleVersion, deviceId: cloud.deviceId() });
        if (!record) return false;
        const { title, date } = exercise.exercise;
        store.add({ sessionId, title, date, record: JSON.stringify(record) });
        return true;
    }

    game.subscribe(() => {
        try {
            const queued = queue();
            const quiet = betweenGames();
            // Not on every change, or a failing cloud would be asked over and over.
            if (quiet && (queued || !wasBetweenGames)) void send();
            wasBetweenGames = quiet;
        } catch (error) {
            console.error("Could not keep the results for upload:", error);
        }
    });

    return {
        send,
        list(): Omit<Extract<ResultsReply, { ok: true }>, "ok"> {
            return {
                sent: game.state().phase === "submitted",
                waiting: store.list().map(({ sessionId, title, date, refused, problem }) => ({
                    sessionId,
                    title,
                    date,
                    refused,
                    problem,
                })),
            };
        },
        /** The host asks for another go, at refused ones too. */
        async retry() {
            await sending;
            store.retryRefused();
            await send();
        },
        /** Writes the record for an admin to upload. Returns where, or null if it can't. */
        async save(sessionId: string): Promise<string | null> {
            const waiting = store.list().find((s) => s.sessionId === sessionId);
            if (!waiting || !resultsDir) return null;
            const words = waiting.title.toLowerCase().match(/[a-z0-9]+/g) ?? ["exercise"];
            const name = `lo-quiz-results-${words.join("-").slice(0, 60)}-${waiting.date}`;
            await mkdir(resultsDir, { recursive: true });

            let path = join(resultsDir, `${name}.json`);
            // The same lesson played twice must not overwrite the first game.
            if (existsSync(path) && (await Bun.file(path).text()) !== waiting.record) {
                path = join(resultsDir, `${name}-${sessionId.slice(0, 8)}.json`);
            }
            await Bun.write(path, waiting.record);
            return path;
        },
    };
}
export type Uploads = ReturnType<typeof createUploads>;
