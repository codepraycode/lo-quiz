import { describe, expect, test } from "bun:test";
import { nextTickAt } from "../question-cycle";
import { standings } from "../standings";
import { step } from "../step";
import type { Action, GameState } from "../types";
import { hostView, playerView, tvView } from "../views";
import { after, expectRejected, join, load, lobby, NOW, play } from "./fixtures";

const pause: Action = { type: "pause" };
const resume: Action = { type: "resume" };
const skip: Action = { type: "skip" };
const end: Action = { type: "end" };
const received: Action = { type: "results_received" };
const ADA = join(1).participantId;

const joined = (settings?: object) => after(lobby(settings), join(1));
const ready = after(joined(), { type: "start" });
const opened = step(ready, { type: "tick" }, NOW + 3000).state;
// The only player gets it right, which closes the question.
const answered: Action = { type: "answer", participantId: ADA, questionIndex: 0, option: 1 };
const closed = step(opened, answered, NOW + 4000).state;
const ended = after(closed, { type: "next" });

function lastRun(state: GameState) {
    if (state.phase === "idle" || state.phase === "loaded") throw new Error("No session");
    return state.runs.at(-1);
}

describe("pause and resume", () => {
    test.each([
        ["lobby", joined()],
        ["question_closed", closed],
    ])("from %s and back", (phase, state) => {
        const paused = step(state, pause, NOW + 5000);
        expect(paused.events).toEqual([{ type: "paused" }]);
        expect(paused.state).toMatchObject({ phase: "paused", resumeTo: phase });
        expect(nextTickAt(paused.state)).toBeNull();

        const resumed = step(paused.state, resume, NOW + 60_000);
        expect(resumed.events).toEqual([{ type: "resumed" }]);
        expect(resumed.state.phase as string).toBe(phase);
        expect(resumed.state).not.toHaveProperty("resumeTo");
    });

    test("the autopilot delay starts again", () => {
        const resumed = step(after(closed, pause), resume, NOW + 60_000).state;
        expect(nextTickAt(resumed)).toBe(NOW + 68_000);
    });

    test.each([play(load), ready, opened])("can't pause in %#", (state) => {
        expectRejected(state, pause, "wrong_state");
    });

    test("can only resume when paused", () => {
        expectRejected(closed, resume, "wrong_state");
        expectRejected(after(closed, pause), pause, "wrong_state");
    });

    test("the TV keeps the last screen under 'paused'", () => {
        expect(tvView(after(closed, pause))).toMatchObject({
            screen: "question_closed",
            paused: true,
            correct: 1,
        });
        expect(tvView(after(joined(), pause))).toMatchObject({ screen: "lobby", paused: true });
        expect(hostView(after(closed, pause))).toMatchObject({ paused: true });
        expect(playerView(after(closed, pause), ADA)).toMatchObject({ screen: "paused" });
    });

    test("pausing in the lobby doesn't make a newcomer late", () => {
        const inLobby = after(joined({ lateJoining: false }), pause);
        expect(step(inLobby, join(2), NOW).events[0]?.type).toBe("participant_registered");
    });
});

describe("skip", () => {
    test("closes the open question without scoring it", () => {
        const { state, events } = step(opened, skip, NOW + 4000);

        expect(events).toEqual([{ type: "question_closed", questionIndex: 0 }]);
        expect(state).toMatchObject({ phase: "question_closed", closedAt: NOW + 4000 });
        expect(lastRun(state)?.skipped).toBe(true);
        expect(standings(state)[0]?.total).toBe(0);
    });

    test("doesn't reveal the answer to the room", () => {
        const skipped = after(opened, skip);

        for (const view of [tvView(skipped), playerView(skipped, ADA)]) {
            expect(view).toMatchObject({ skipped: true });
            expect(JSON.stringify(view)).not.toContain('"correct"');
        }
        expect(hostView(skipped)).toMatchObject({ skipped: true, correct: 1 });
    });

    test("only while a question is open", () => {
        for (const state of [joined(), ready, closed]) {
            expectRejected(state, skip, "wrong_state");
        }
    });
});

describe("end", () => {
    test.each([
        ["lobby", joined()],
        ["question_ready", ready],
        ["question_open", opened],
        ["question_closed", closed],
        ["paused", after(closed, pause)],
    ])("from %s", (_phase, state) => {
        const result = step(state, end, NOW + 5000);

        expect(result.events).toEqual([{ type: "game_ended" }]);
        expect(result.state.phase).toBe("ended");
        expect(nextTickAt(result.state)).toBeNull();
    });

    test("a question cut short is not scored", () => {
        const state = after(opened, end);

        expect(lastRun(state)?.skipped).toBe(true);
        expect(standings(state)[0]?.total).toBe(0);
    });

    test("a finished question keeps its score", () => {
        expect(standings(after(closed, end))[0]?.total).toBe(1);
    });

    test("needs a session that hasn't ended", () => {
        expectRejected(play(load), end, "wrong_state");
        expectRejected(ended, end, "session_ended");
        expectRejected(ended, resume, "session_ended");
    });
});

describe("results received: ended → submitted", () => {
    test("marks the session submitted", () => {
        const { state, events } = step(ended, received, NOW);

        expect(events).toEqual([{ type: "results_submitted" }]);
        expect(state.phase).toBe("submitted");
        expect(tvView(state)).toEqual(tvView(ended));
    });

    test("only once, and only after the end", () => {
        expectRejected(closed, received, "wrong_state");
        expectRejected(after(ended, received), received, "wrong_state");
        expectRejected(after(ended, received), end, "session_ended");
    });
});
