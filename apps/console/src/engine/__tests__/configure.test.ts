import { describe, expect, test } from "bun:test";
import { nextTickAt } from "../question-cycle";
import { recover } from "../recovery";
import { step } from "../step";
import type { Action, GameState } from "../types";
import { playerView, tvView } from "../views";
import {
    after,
    examplePackage,
    expectRejected,
    join,
    load,
    NOW,
    open,
    people,
    play,
} from "./fixtures";

const [first] = examplePackage.questions;
const game = {
    ...examplePackage,
    exercise: { ...examplePackage.exercise, groupMin: 2, groupMax: 6 },
    questions: [first, { ...first, id: "44444444-4444-4444-4444-444444444444" }],
};
const ADA = join(1).participantId;

const configure = (settings: object): Action => ({
    type: "configure",
    settings: { groupCount: 3, ...settings },
});

/** A lobby of 3 groups with `count` people in it. */
function lobbyOf(count: number, settings: object = {}) {
    let state = play(
        { ...load, package: game },
        { ...open, settings: { groupCount: 3, ...settings } },
    );
    for (let n = 1; n <= count; n += 1) state = after(state, join(n));
    return state;
}

const groupsOf = (state: GameState) => people(state).map((p) => p.groupIndex);

const choose = (n: number, groupIndex: number): Action => ({
    type: "choose_group",
    participantId: join(n).participantId,
    groupIndex,
});

const opened = (settings: object = {}) => {
    const ready = after(lobbyOf(2, settings), { type: "start" });
    return step(ready, { type: "tick" }, NOW + 3000).state;
};
// Both answer, so it closes at NOW + 4 s. Option 1 is correct.
const closed = (settings: object = {}) =>
    [1, 2].reduce(
        (state, n) =>
            step(
                state,
                {
                    type: "answer",
                    participantId: join(n).participantId,
                    questionIndex: 0,
                    option: 1,
                },
                NOW + 4000,
            ).state,
        opened(settings),
    );

describe("when settings can change", () => {
    test.each([
        ["lobby", lobbyOf(2)],
        ["paused in the lobby", after(lobbyOf(2), { type: "pause" })],
        ["between questions", closed()],
        ["paused between questions", after(closed(), { type: "pause" })],
    ])("%s", (_when, state) => {
        const result = step(state, configure({ tvSound: true }), NOW);

        expect(result.events).toEqual([{ type: "settings_changed" }]);
        expect(result.state).toMatchObject({ phase: state.phase, settings: { tvSound: true } });
    });

    test("never around a question", () => {
        expectRejected(after(lobbyOf(2), { type: "start" }), configure({}), "wrong_state");
        expectRejected(opened(), configure({}), "wrong_state");
    });

    test("not without a session, nor after it", () => {
        expectRejected(play(), configure({}), "wrong_state");
        expectRejected(after(closed(), { type: "end" }), configure({}), "session_ended");
    });

    test("only to settings that are valid for the exercise", () => {
        expectRejected(lobbyOf(2), configure({ groupCount: 7 }), "invalid_payload");
        expectRejected(lobbyOf(2), configure({ getReadyS: 9 }), "invalid_payload");
    });
});

describe("the number of groups", () => {
    test("is fixed once the game has started", () => {
        expectRejected(closed(), configure({ groupCount: 4 }), "wrong_state");
        expectRejected(
            after(closed(), { type: "pause" }),
            configure({ groupCount: 2 }),
            "wrong_state",
        );
    });

    test("stays fixed after a crash in the first countdown", () => {
        const crashed = recover(after(lobbyOf(2), { type: "start" })).state;
        expectRejected(crashed, configure({ groupCount: 4 }), "wrong_state");
    });

    test("fewer, in auto: the removed group's members fill the smallest", () => {
        // Groups: 0 1 2 0 1 2 0, so group 0 has one more.
        const state = after(lobbyOf(7), configure({ groupCount: 2 }));
        expect(groupsOf(state)).toEqual([0, 1, 1, 0, 1, 0, 0]);
    });

    test("fewer, in self-select: they pick again", () => {
        let state = lobbyOf(2, { assignmentMode: "self_select" });
        state = after(after(state, choose(1, 0)), choose(2, 2));
        const result = after(state, configure({ groupCount: 2, assignmentMode: "self_select" }));

        expect(groupsOf(result)).toEqual([0, null]);
        expect(playerView(result, join(2).participantId)).toMatchObject({
            screen: "choose_group",
        });
    });

    test("more: nobody moves, and newcomers fill the new group", () => {
        const state = after(lobbyOf(3), configure({ groupCount: 4 }));

        expect(groupsOf(state)).toEqual([0, 1, 2]);
        expect(groupsOf(after(state, join(4)))).toEqual([0, 1, 2, 3]);
    });
});

describe("assignment mode", () => {
    test("switching to auto places those still waiting, in join order", () => {
        let state = lobbyOf(4, { assignmentMode: "self_select" });
        state = after(state, choose(2, 0));
        state = after(state, configure({ assignmentMode: "auto" }));

        expect(groupsOf(state)).toEqual([1, 0, 2, 0]);
    });

    test("a removed participant is left alone", () => {
        let state = lobbyOf(2, { assignmentMode: "self_select" });
        state = after(state, { type: "remove_participant", participantId: ADA });

        expect(groupsOf(after(state, configure({ assignmentMode: "auto" })))).toEqual([null, 0]);
    });

    test("switching to self-select moves nobody", () => {
        const state = after(lobbyOf(3), configure({ assignmentMode: "self_select" }));
        expect(groupsOf(state)).toEqual([0, 1, 2]);
    });
});

describe("reveal mode", () => {
    test.each([
        ["stats_only", "answer_and_stats", false],
        ["answer_and_stats", "stats_only", true],
    ])("from %s to %s leaves the screen as it was", (from, to, shows) => {
        const state = after(closed({ revealMode: from }), configure({ revealMode: to }));

        expect("correct" in tvView(state)).toBe(shows);
        expect(JSON.stringify(playerView(state, ADA)).includes('"correct"')).toBe(shows);
    });

    test("applies from the next question", () => {
        let state = after(closed({ revealMode: "stats_only" }), configure({}));
        state = after(state, { type: "next" });
        state = step(state, { type: "tick" }, NOW + 60_000).state;
        state = after(state, { type: "skip" });

        expect(state).toMatchObject({ runs: [{}, { revealMode: "answer_and_stats" }] });
    });
});

describe("autopilot timing", () => {
    const later = NOW + 120_000;

    test("switching to autopilot counts from the change", () => {
        const state = step(
            closed({ advanceMode: "manual" }),
            configure({ advanceMode: "autopilot" }),
            later,
        ).state;

        expect(nextTickAt(state)).toBe(later + 8000);
    });

    test("so does a new delay", () => {
        const state = step(closed(), configure({ autopilotDelayS: 20 }), later).state;
        expect(nextTickAt(state)).toBe(later + 20_000);
    });

    test("an unrelated change leaves the countdown alone", () => {
        const before = closed();
        const state = step(before, configure({ groupNames: ["Lions"] }), NOW + 6000).state;

        expect(nextTickAt(state)).toBe(nextTickAt(before));
    });
});
