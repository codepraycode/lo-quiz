import { describe, expect, test } from "bun:test";
import { load, open } from "../engine/__tests__/fixtures";
import { createGame } from "../game";
import { fakeClock } from "./fake-clock";

const join = {
    type: "register",
    participantId: "00000000-0000-0000-0000-000000000001",
    sessionToken: "token",
    fullName: "Ada Obi",
    phone: "08030000001",
} as const;

function started() {
    const time = fakeClock();
    const game = createGame({ clock: time.clock });
    game.apply(load, open, join, { type: "start" });
    return { game, time };
}

describe("game", () => {
    test("runs the countdown, the question and autopilot on its own timer", () => {
        const { game, time } = started();

        time.advance(2999);
        expect(game.state().phase).toBe("question_ready");
        time.advance(1);
        expect(game.state().phase).toBe("question_open");
        // 20 s and 250 ms of grace.
        time.advance(20_250);
        expect(game.state().phase).toBe("question_closed");
        time.advance(8000);
        // The only question was the last.
        expect(game.state().phase).toBe("ended");
        expect(time.pending()).toBe(0);
    });

    test("a pause stops the timer", () => {
        const { game, time } = started();
        time.advance(30_000 - 6750);
        game.apply({ type: "pause" });
        time.advance(600_000);

        expect(game.state().phase).toBe("paused");
        expect(time.pending()).toBe(0);
    });

    test("tells listeners after each change, and not after a refusal", () => {
        const { game } = started();
        let changes = 0;
        game.subscribe(() => {
            changes += 1;
        });

        expect(game.apply({ type: "next" })).toEqual({ ok: false, code: "wrong_state" });
        expect(changes).toBe(0);
        game.apply({ type: "end" });
        expect(changes).toBe(1);
    });

    test("several actions happen together or not at all", () => {
        const game = createGame({ clock: fakeClock().clock });

        expect(game.apply(load, { ...open, settings: { groupCount: 99 } })).toEqual({
            ok: false,
            code: "invalid_payload",
        });
        expect(game.state().phase).toBe("idle");
    });

    test("waits again if its timer fires early", () => {
        const time = fakeClock();
        let early = true;
        const game = createGame({
            clock: {
                now: time.clock.now,
                schedule(fn, ms) {
                    const delay = early && ms > 0 ? ms - 1 : ms;
                    early = false;
                    return time.clock.schedule(fn, delay);
                },
            },
        });
        game.apply(load, open, join, { type: "start" });
        time.advance(3000);

        expect(game.state().phase).toBe("question_open");
    });
});
