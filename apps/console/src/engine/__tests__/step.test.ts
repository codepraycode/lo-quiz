import { describe, expect, test } from "bun:test";
import { initialState, step } from "../step";
import type { Action, GameState, RejectionCode } from "../types";

const NOW = 1_000_000;

const examplePackage = {
    packageVersion: 1,
    exercise: {
        id: "22222222-2222-2222-2222-222222222222",
        title: "Sample exercise",
        date: "2026-12-06",
        groupMin: 2,
        groupMax: 4,
    },
    questions: [
        {
            id: "33333333-3333-3333-3333-333333333333",
            type: "multiple_choice",
            category: "general",
            prompt: "Who succeeded Moses as leader of Israel?",
            options: ["Aaron", "Joshua"],
            correctIndex: 1,
        },
    ],
    branding: {},
};

const load: Action = { type: "load_exercise", package: examplePackage };
const open: Action = {
    type: "open_lobby",
    sessionId: "55555555-5555-5555-5555-555555555555",
    settings: {},
};

const play = (...actions: Action[]): GameState =>
    actions.reduce((state, action) => step(state, action, NOW).state, initialState);

/** Checks that the action is refused with `code` and that nothing changed. */
function expectRejected(state: GameState, action: Action, code: RejectionCode) {
    const result = step(state, action, NOW);
    expect(result.events).toEqual([{ type: "rejected", code }]);
    expect(result.state).toBe(state);
}

describe("load exercise: idle → loaded", () => {
    test("keeps the checked package", () => {
        const { state, events } = step(initialState, load, NOW);

        expect(events).toEqual([{ type: "exercise_loaded" }]);
        expect(state).toMatchObject({
            phase: "loaded",
            exercise: { packageVersion: 1, branding: { churchName: null } },
        });
    });

    test.each([null, {}, { ...examplePackage, questions: [] }])("refuses %p", (bad) => {
        expectRejected(initialState, { type: "load_exercise", package: bad }, "invalid_payload");
    });

    test("only from idle", () => {
        expectRejected(play(load), load, "wrong_state");
        expectRejected(play(load, open), load, "wrong_state");
    });
});

describe("open lobby: loaded → lobby", () => {
    test("starts an empty session with the settings filled in", () => {
        const { state, events } = step(play(load), open, NOW);

        expect(events).toEqual([{ type: "lobby_opened" }]);
        expect(state).toMatchObject({
            phase: "lobby",
            sessionId: "55555555-5555-5555-5555-555555555555",
            // The default of 5 groups is brought down to this exercise's maximum.
            settings: { groupCount: 4, revealMode: "answer_and_stats" },
            participants: [],
            runs: [],
        });
    });

    test.each([
        { ...open, settings: { groupCount: 5 } },
        { ...open, settings: null },
        { ...open, sessionId: "" },
    ])("refuses %p", (action) => {
        expectRejected(play(load), action, "invalid_payload");
    });

    test("only from loaded", () => {
        expectRejected(initialState, open, "wrong_state");
        expectRejected(play(load, open), open, "wrong_state");
    });

    test("never holds a host PIN", () => {
        const state = play(load, { ...open, settings: { hostPin: "1234" } });
        expect(JSON.stringify(state)).not.toContain("hostPin");
    });
});

describe("purity", () => {
    test("the state passed in is not changed", () => {
        const loaded = play(load);
        const before = structuredClone(loaded);
        step(loaded, open, NOW);

        expect(loaded).toEqual(before);
    });

    test("replaying saved actions rebuilds the same state", () => {
        // As they would come back from disk.
        const saved: Action[] = JSON.parse(JSON.stringify([load, open]));

        expect(play(...saved)).toEqual(play(load, open));
    });
});
