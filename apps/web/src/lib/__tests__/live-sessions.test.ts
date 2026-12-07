import { describe, expect, test } from "bun:test";
import { HEARTBEAT } from "@lo-quiz/shared";
import {
    joinByPin,
    joinStatus,
    type LiveStore,
    openSession,
    receiveHeartbeat,
    type StoredSession,
} from "../live-sessions";

const EXERCISE = "00000000-0000-0000-0000-000000000001";
const SESSION = "00000000-0000-0000-0000-000000000002";
const NOW = Date.parse("2026-12-13T09:00:00Z");
const request = { exerciseId: EXERCISE, sessionId: SESSION, settings: {} };
const beat = {
    phase: "lobby",
    wifiName: "Church Hall",
    localUrl: "http://192.168.0.2:4747",
    lobbyOpen: true,
    registered: 3,
    groups: [{ name: "Faith", members: 3 }],
};

type Setup = {
    exercise?: string | null;
    existing?: StoredSession | null;
    created?: "created" | "taken";
    saved?: "saved" | "missing" | "taken";
    live?: { title: string; live_state: unknown }[];
};

function setup({
    exercise = "ready",
    existing = null,
    created = "created",
    saved = "saved",
    live = [],
}: Setup = {}) {
    const calls: unknown[][] = [];
    const store: LiveStore = {
        exerciseStatus: async () => exercise,
        findSession: async () => existing,
        endSilent: async (...args) => void calls.push(["endSilent", ...args]),
        create: async (session) => {
            calls.push(["create", session.device_id]);
            return created;
        },
        beat: async (...args) => {
            calls.push(["beat", ...args]);
            return saved;
        },
        liveSince: async (since) => {
            calls.push(["liveSince", since]);
            return live;
        },
    };
    return { store, calls };
}

const open = (options?: Setup, input: unknown = request) => {
    const { store, calls } = setup(options);
    return openSession(input, "laptop", store, NOW).then((answer) => ({ answer, calls }));
};

describe("opening a session", () => {
    test("creates it, after clearing away ones that went silent", async () => {
        const { answer, calls } = await open();
        expect(answer.body).toEqual({ ok: true, data: { accepted: true } });
        expect(calls).toEqual([
            ["endSilent", EXERCISE, new Date(NOW - HEARTBEAT.liveForMs)],
            ["create", "laptop"],
        ]);
    });

    test("is refused while another is live", async () => {
        const { answer } = await open({ created: "taken" });
        expect(answer).toMatchObject({ status: 409, body: { code: "session_live" } });
    });

    test.each([null, "draft", "collecting", "archived"])(
        "needs a ready or played exercise, not %p",
        async (exercise) => {
            const { answer, calls } = await open({ exercise });
            expect(answer).toMatchObject({ body: { code: "not_available" } });
            expect(calls).toEqual([]);
        },
    );

    const mine = { exercise_id: EXERCISE, device_id: "laptop", status: "live" };
    test.each([
        [mine, true],
        [{ ...mine, device_id: "other" }, false],
        [{ ...mine, status: "submitted" }, false],
    ])("said again for %o is accepted: %p", async (existing, accepted) => {
        const { answer, calls } = await open({ existing });
        expect(answer.body).toEqual({ ok: true, data: { accepted } });
        expect(calls).toEqual([]);
    });

    test("must make sense", async () => {
        const { answer } = await open({}, { exerciseId: "x" });
        expect(answer.status).toBe(400);
    });
});

describe("a heartbeat", () => {
    test("is saved against the sending laptop", async () => {
        const { store, calls } = setup();
        const answer = await receiveHeartbeat(SESSION, beat, "laptop", store, NOW);

        expect(answer.status).toBe(200);
        expect(calls[0]).toEqual([
            "beat",
            SESSION,
            "laptop",
            { status: "live", live_state: beat, last_heartbeat_at: new Date(NOW).toISOString() },
        ]);
    });

    test("saying the game ended ends the session", async () => {
        const { store, calls } = setup();
        await receiveHeartbeat(SESSION, { ...beat, phase: "ended" }, "laptop", store, NOW);
        expect(calls[0]?.[3]).toMatchObject({ status: "ended" });
    });

    test("for a session that isn't this laptop's is refused", async () => {
        const { store } = setup({ saved: "missing" });
        const answer = await receiveHeartbeat(SESSION, beat, "laptop", store, NOW);
        expect(answer).toMatchObject({ status: 404, body: { code: "not_available" } });
    });

    test("with a join link that isn't a web address is refused", async () => {
        const { store, calls } = setup();
        const bad = { ...beat, localUrl: "javascript:alert(1)" };
        expect((await receiveHeartbeat(SESSION, bad, "laptop", store, NOW)).status).toBe(400);
        expect(calls).toEqual([]);
    });
});

describe("the join page's status", () => {
    test("gives only title, Wi-Fi name and links, for sessions heard from lately", async () => {
        const { store, calls } = setup({
            live: [
                { title: "Faith", live_state: beat },
                { title: "Broken", live_state: null },
            ],
        });

        expect(await joinStatus(store, NOW)).toEqual({
            quizzes: [{ title: "Faith", wifiName: "Church Hall", localUrl: beat.localUrl }],
        });
        expect(calls[0]).toEqual(["liveSince", new Date(NOW - HEARTBEAT.liveForMs)]);
    });

    test("outlasts the longest question", () => {
        expect(HEARTBEAT.liveForMs).toBeGreaterThan(120_000 + 5_000 + HEARTBEAT.everyMs);
    });
});

describe("finding a quiz by its game PIN", () => {
    const live = [
        { title: "Faith", live_state: { ...beat, pin: "482913" } },
        { title: "Hope", live_state: { ...beat, pin: "207745", wifiName: "Youth Hall" } },
        // A laptop from before game PINs: on the join page, but not findable by PIN.
        { title: "Old", live_state: beat },
        { title: "Broken", live_state: null },
    ];

    test("gives the quiz with that PIN, and only what the join page gives", async () => {
        const { store, calls } = setup({ live });
        expect(await joinByPin(store, "482913", NOW)).toEqual({
            quizzes: [{ title: "Faith", wifiName: "Church Hall", localUrl: beat.localUrl }],
        });
        expect(calls[0]).toEqual(["liveSince", new Date(NOW - HEARTBEAT.liveForMs)]);
    });

    test("reads a PIN as it is typed on a phone", async () => {
        const { store } = setup({ live });
        expect(await joinByPin(store, " 207 745 ", NOW)).toMatchObject({
            quizzes: [{ title: "Hope", wifiName: "Youth Hall" }],
        });
    });

    test("gives an empty list when nothing live has that PIN", async () => {
        const { store } = setup({ live });
        expect(await joinByPin(store, "111111", NOW)).toEqual({ quizzes: [] });
    });

    test("gives every quiz when two share a PIN, so the student can choose", async () => {
        const twin = { title: "Joy", live_state: { ...beat, pin: "482913" } };
        const { store } = setup({ live: [...live, twin] });
        const found = await joinByPin(store, "482913", NOW);
        expect(found?.quizzes.map((q) => q.title)).toEqual(["Faith", "Joy"]);
    });

    test("is null, without asking the database, for what can't be a PIN", async () => {
        const { store, calls } = setup({ live });
        expect(await joinByPin(store, "12ab", NOW)).toBeNull();
        expect(calls).toEqual([]);
    });
});
