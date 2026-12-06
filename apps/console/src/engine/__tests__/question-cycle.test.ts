import { describe, expect, test } from "bun:test";
import { nextTickAt } from "../question-cycle";
import { initialState, step } from "../step";
import type { Action, GameState } from "../types";
import { examplePackage, expectRejected, join, load, NOW, open, play } from "./fixtures";

const [first] = examplePackage.questions;
const twoQuestions = {
    ...examplePackage,
    questions: [
        first,
        {
            ...first,
            id: "44444444-4444-4444-4444-444444444444",
            type: "true_false",
            options: ["True", "False"],
            timeLimitS: 30,
        },
    ],
};

const start: Action = { type: "start" };
const next: Action = { type: "next" };
const tick: Action = { type: "tick" };

type At = [Action, number];

const run = (state: GameState, ...actions: At[]) =>
    actions.reduce((s, [action, at]) => step(s, action, at).state, state);

const lobbyOfTwo = (settings: object = {}) =>
    run(
        initialState,
        [{ ...load, package: twoQuestions }, NOW],
        [{ ...open, settings }, NOW],
        [join(1), NOW],
        [join(2), NOW],
    );

/** Sends `tick` exactly when the engine asks for it. */
const onTime = (state: GameState) => run(state, [tick, nextTickAt(state) as number]);

const started = (settings?: object) => run(lobbyOfTwo(settings), [start, NOW]);
const opened = (settings?: object) => onTime(started(settings));
const closed = (settings?: object) => onTime(opened(settings));

function runsOf(state: GameState) {
    if (state.phase === "idle" || state.phase === "loaded") throw new Error("No session");
    return state.runs;
}

describe("start: lobby → question_ready", () => {
    test("counts down to the first question", () => {
        const { state, events } = step(lobbyOfTwo(), start, NOW);

        expect(events).toEqual([{ type: "question_ready", questionIndex: 0 }]);
        expect(state).toMatchObject({ phase: "question_ready", opensAt: NOW + 3000, runs: [] });
    });

    test("needs at least one participant who isn't removed", () => {
        const empty = play(load, open);
        expectRejected(empty, start, "wrong_state");

        const removed = run(
            empty,
            [join(1), NOW],
            [{ type: "remove_participant", participantId: join(1).participantId }, NOW],
        );
        expectRejected(removed, start, "wrong_state");
    });

    test("only from the lobby", () => {
        expectRejected(initialState, start, "wrong_state");
        expectRejected(started(), start, "wrong_state");
        expectRejected(closed(), start, "wrong_state");
    });
});

describe("get-ready timer: question_ready → question_open", () => {
    test("opens with the question's time and who is eligible", () => {
        const { state, events } = step(started(), tick, NOW + 3000);

        expect(events).toEqual([{ type: "question_opened", questionIndex: 0 }]);
        expect(state.phase).toBe("question_open");
        expect(runsOf(state)).toEqual([
            {
                questionIndex: 0,
                openedAt: NOW + 3000,
                // Multiple choice with no time of its own: 20 s.
                endsAt: NOW + 23_000,
                eligible: { [join(1).participantId]: 0, [join(2).participantId]: 1 },
                answers: {},
                skipped: false,
                revealMode: "answer_and_stats",
            },
        ]);
    });

    test("is refused before the countdown ends", () => {
        const state = started();
        const early = step(state, tick, NOW + 2999);

        expect(early.events).toEqual([{ type: "rejected", code: "wrong_state" }]);
        expect(early.state).toBe(state);
    });

    test("a countdown of 0 is due at once", () => {
        expect(nextTickAt(started({ getReadyS: 0 }))).toBe(NOW);
    });

    test("leaves out the removed and those without a group", () => {
        const choose: Action = {
            type: "choose_group",
            participantId: join(2).participantId,
            groupIndex: 1,
        };
        const waiting = run(
            lobbyOfTwo({ assignmentMode: "self_select" }),
            [choose, NOW],
            [start, NOW],
        );

        expect(runsOf(onTime(waiting))[0]?.eligible).toEqual({ [join(2).participantId]: 1 });
    });

    test("eligibility doesn't change when someone joins late", () => {
        const state = opened();
        const later = run(state, [join(3), NOW + 4000]);

        expect(runsOf(later)).toEqual(runsOf(state));
    });
});

describe("question timer: question_open → question_closed", () => {
    // Opened at NOW + 3 s for 20 s, then 250 ms of grace.
    const closesAt = NOW + 23_250;

    test("waits for the grace after the deadline", () => {
        const state = opened();
        expect(nextTickAt(state)).toBe(closesAt);
        expect(step(state, tick, closesAt - 1).state).toBe(state);

        const { state: after, events } = step(state, tick, closesAt);
        expect(events).toEqual([{ type: "question_closed", questionIndex: 0 }]);
        expect(after).toMatchObject({ phase: "question_closed", closedAt: closesAt });
    });

    test("the host can't move on while it is open", () => {
        expectRejected(opened(), next, "wrong_state");
    });
});

describe("next: question_closed → question_ready or ended", () => {
    test("the host moves to the next question", () => {
        const { state, events } = step(closed(), next, NOW + 25_000);

        expect(events).toEqual([{ type: "question_ready", questionIndex: 1 }]);
        expect(state).toMatchObject({ phase: "question_ready", opensAt: NOW + 28_000 });
        expect(state).not.toHaveProperty("closedAt");
    });

    test("autopilot moves on after its delay", () => {
        const state = closed();
        expect(nextTickAt(state)).toBe(NOW + 23_250 + 8000);
        expect(onTime(state).phase).toBe("question_ready");
    });

    test("manual mode waits for the host", () => {
        const state = closed({ advanceMode: "manual" });

        expect(nextTickAt(state)).toBeNull();
        expectRejected(state, tick, "wrong_state");
        expect(step(state, next, NOW + 25_000).state.phase).toBe("question_ready");
    });

    test("the second question uses its own time", () => {
        const state = onTime(onTime(closed()));
        const [, second] = runsOf(state);

        expect(second?.questionIndex).toBe(1);
        expect((second?.endsAt ?? 0) - (second?.openedAt ?? 0)).toBe(30_000);
    });

    test("ends after the last question", () => {
        const last = onTime(onTime(onTime(closed())));
        const { state, events } = step(last, next, NOW + 90_000);

        expect(events).toEqual([{ type: "game_ended" }]);
        expect(state.phase).toBe("ended");
        expect(nextTickAt(state)).toBeNull();
        expect(runsOf(state)).toHaveLength(2);
    });
});
