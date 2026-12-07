import { describe, expect, test } from "bun:test";
import { join as path } from "node:path";
import {
    gamePin,
    HEARTBEAT,
    heartbeatRequestSchema,
    openSessionRequestSchema,
} from "@lo-quiz/shared";
import type { Cloud } from "../cloud";
import type { Action } from "../engine/types";
import { createGame } from "../game";
import { createHeartbeat } from "../heartbeat";
import { fakeClock } from "./fake-clock";

const sample = await Bun.file(path(import.meta.dir, "../../sample/sample-exercise.json")).json();
const SESSION = "00000000-0000-0000-0000-000000000001";

type Reply = Awaited<ReturnType<Cloud["post"]>>;
const accepted: Reply = { ok: true, data: { accepted: true } };

function setup({ downloaded = true, activated = true, url = "http://192.168.0.2:4747" } = {}) {
    const time = fakeClock();
    const game = createGame({ clock: time.clock });
    const sent: { path: string; body: Record<string, unknown>; phase: string }[] = [];
    const cloudSide = { reply: accepted };
    const delays: number[] = [];
    let next: (() => void) | null = null;
    const heartbeat = createHeartbeat({
        game,
        cloud: {
            deviceId: () => (activated ? "device" : null),
            post: async (to: string, json: string) => {
                // The phase at the moment of sending: never one with a question.
                sent.push({ path: to, body: JSON.parse(json), phase: game.state().phase });
                return cloudSide.reply;
            },
        } as Partial<Cloud> as Cloud,
        join: () => ({ url, wifiName: "Church Hall" }),
        isDownloaded: () => downloaded,
        schedule: (fn, ms) => {
            delays.push(ms);
            next = fn;
            return () => {
                if (next === fn) next = null;
            };
        },
    });
    const settle = () => Bun.sleep(1);
    const must = async (...actions: Action[]) => {
        const applied = game.apply(...actions);
        if (!applied.ok) throw new Error(applied.code);
        await settle();
    };
    /** The timer fires, if one is set. */
    const fire = async () => {
        const due = next;
        next = null;
        due?.();
        await settle();
        return Boolean(due);
    };
    const openLobby = () =>
        must(
            { type: "load_exercise", package: sample },
            { type: "open_lobby", sessionId: SESSION, settings: { groupCount: 2 } },
        );
    const register = () =>
        must({
            type: "register",
            participantId: "00000000-0000-0000-0000-0000000000a1",
            sessionToken: "t",
            fullName: "Test Player",
            phone: "08030000001",
        });
    return { game, time, sent, cloudSide, delays, must, fire, openLobby, register, heartbeat };
}

const BEAT = `/api/console/sessions/${SESSION}/heartbeat`;

describe("the heartbeat", () => {
    test("announces the lobby, then reports it without naming anyone", async () => {
        const all = setup();
        await all.openLobby();
        await all.register();
        await all.fire();

        expect(all.sent.map((s) => s.path)).toEqual(["/api/console/sessions", BEAT, BEAT]);
        expect(openSessionRequestSchema.safeParse(all.sent[0]?.body).success).toBe(true);
        const last = heartbeatRequestSchema.parse(all.sent.at(-1)?.body);
        expect(last).toMatchObject({
            phase: "lobby",
            wifiName: "Church Hall",
            // The same PIN the TV shows, so a student can find the quiz by it.
            pin: gamePin(SESSION),
            lobbyOpen: true,
            registered: 1,
        });
        expect(last.groups.map((g) => g.members).sort()).toEqual([0, 1]);
        expect(JSON.stringify(all.sent)).not.toContain("Test Player");
        expect(JSON.stringify(all.sent)).not.toContain("8030000001");
        expect(all.delays.at(-1)).toBe(HEARTBEAT.everyMs);
    });

    test("is silent while a question is coming or open, and says goodbye at the end", async () => {
        const all = setup();
        await all.openLobby();
        await all.register();
        await all.must({ type: "start" });
        const before = all.sent.length;
        expect(await all.fire()).toBe(false);
        all.time.advance(3000);
        await Bun.sleep(1);
        expect(all.game.state().phase).toBe("question_open");
        expect(all.sent).toHaveLength(before);

        await all.must({ type: "end" });
        expect(all.sent.at(-1)?.body).toMatchObject({ phase: "ended", lobbyOpen: false });
        expect(await all.fire()).toBe(false);
        expect(all.sent.every((s) => !s.phase.startsWith("question_o"))).toBe(true);
        expect(all.sent.every((s) => s.phase !== "question_ready")).toBe(true);
    });

    test("starts again between questions", async () => {
        const all = setup();
        await all.openLobby();
        await all.register();
        await all.must({ type: "start" });
        for (let i = 0; i < 200 && all.game.state().phase !== "question_closed"; i++) {
            all.time.advance(1000);
        }
        await Bun.sleep(1);

        expect(all.sent.at(-1)?.body).toMatchObject({ phase: "question_closed" });
    });

    test.each([
        ["an exercise from a file", { downloaded: false }],
        ["a laptop that isn't activated", { activated: false }],
    ])("sends nothing for %s", async (_, options) => {
        const all = setup(options);
        await all.openLobby();
        await all.fire();
        expect(all.sent).toEqual([]);
    });

    test("tries again, more slowly, while the cloud can't be reached", async () => {
        const all = setup();
        all.cloudSide.reply = { ok: false, code: null, problem: "No internet." };
        await all.openLobby();
        expect(all.delays).toEqual([HEARTBEAT.retryMs]);

        all.cloudSide.reply = accepted;
        await all.fire();
        expect(all.sent.at(-1)?.path).toBe(BEAT);
    });

    test("announces again if the cloud has forgotten the session", async () => {
        const all = setup();
        await all.openLobby();
        all.cloudSide.reply = { ok: false, code: "not_available", problem: "Gone." };
        await all.fire();
        all.cloudSide.reply = accepted;
        await all.fire();

        expect(all.sent.slice(-2).map((s) => s.path)).toEqual(["/api/console/sessions", BEAT]);
    });
});
