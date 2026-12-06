import { describe, expect, test } from "bun:test";
import { step } from "../step";
import type { Action, GameState } from "../types";
import {
    after,
    examplePackage,
    expectRejected,
    join,
    load,
    lobby,
    NOW,
    open,
    play,
} from "./fixtures";

const OPENED = NOW + 3000;
// 20 s question, then 250 ms of grace.
const TOO_LATE = OPENED + 20_250;

const answer = (n: number, option = 0, questionIndex = 0): Action => ({
    type: "answer",
    participantId: join(n).participantId,
    questionIndex,
    option,
});

const ready = (() => {
    let state = lobby();
    for (const n of [1, 2]) state = after(state, join(n));
    return after(state, { type: "start" });
})();
const opened = step(ready, { type: "tick" }, OPENED).state;
const timedOut = step(opened, { type: "tick" }, TOO_LATE).state;

const send = (state: GameState, action: Action, at = OPENED + 1000) => step(state, action, at);

function firstRun(state: GameState) {
    if (state.phase === "idle" || state.phase === "loaded") throw new Error("No session");
    return state.runs[0];
}

describe("answer", () => {
    test("is recorded with the time it arrived", () => {
        const { state, events } = send(opened, answer(1, 1));

        expect(events).toEqual([
            { type: "answer_accepted", participantId: join(1).participantId, questionIndex: 0 },
        ]);
        expect(state.phase).toBe("question_open");
        expect(firstRun(state)?.answers).toEqual({
            [join(1).participantId]: { option: 1, receivedAt: OPENED + 1000 },
        });
    });

    test("closes the question once everyone eligible has answered", () => {
        const one = send(opened, answer(1)).state;
        const { state, events } = send(one, answer(2), OPENED + 2000);

        expect(events.map((e) => e.type)).toEqual(["answer_accepted", "question_closed"]);
        expect(state).toMatchObject({ phase: "question_closed", closedAt: OPENED + 2000 });
    });

    test("the first answer counts and can't be changed", () => {
        const one = send(opened, answer(1, 0)).state;
        expectRejected(one, answer(1, 1), "duplicate");
    });

    test("a re-sent answer is called a duplicate even after the question closed", () => {
        const both = send(send(opened, answer(1)).state, answer(2)).state;
        expectRejected(both, answer(1), "duplicate");
    });

    test("is accepted within the 250 ms grace and not after", () => {
        expect(send(opened, answer(1), TOO_LATE - 1).events[0]?.type).toBe("answer_accepted");
        // Even if the timer's tick hasn't been handled yet.
        expect(send(opened, answer(1), TOO_LATE).events).toEqual([
            { type: "rejected", code: "late" },
        ]);
    });

    test("is late once the question has closed", () => {
        expectRejected(timedOut, answer(1), "late");
    });

    test("is late for an earlier question once a later one is running", () => {
        const [first] = examplePackage.questions;
        const second = { ...first, id: "44444444-4444-4444-4444-444444444444" };
        const twoQuestions = { ...examplePackage, questions: [first, second] };

        let state = play({ ...load, package: twoQuestions }, open, join(1), { type: "start" });
        state = step(state, { type: "tick" }, OPENED).state;
        state = step(state, { type: "tick" }, TOO_LATE).state;
        state = after(state, { type: "next" });
        expectRejected(state, answer(1), "late");

        state = step(state, { type: "tick" }, TOO_LATE + 3000).state;
        expectRejected(state, answer(1), "late");
    });

    test("is refused from someone who wasn't eligible when it opened", () => {
        const withLateJoiner = after(opened, join(3));

        expectRejected(withLateJoiner, answer(3), "not_eligible");
        expectRejected(opened, answer(9), "not_eligible");
        expectRejected(
            opened,
            { ...answer(1), participantId: "toString" } as Action,
            "not_eligible",
        );
    });

    test.each([-1, 2, 0.5])("refuses option %p of a two-option question", (option) => {
        const result = send(opened, answer(1, option));

        expect(result.events).toEqual([{ type: "rejected", code: "invalid_payload" }]);
        expect(result.state).toBe(opened);
    });

    test("is refused for a question that hasn't opened", () => {
        expectRejected(play(load), answer(1), "wrong_state");
        expectRejected(ready, answer(1), "wrong_state");
        expectRejected(opened, answer(1, 0, 1), "wrong_state");
    });

    test("is refused once the session has ended", () => {
        expectRejected(after(timedOut, { type: "next" }), answer(1), "session_ended");
    });
});
