import { expect } from "bun:test";
import { initialState, step } from "../step";
import type { Action, GameState, RejectionCode } from "../types";

export const NOW = 1_000_000;

export const examplePackage = {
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

export const load = { type: "load_exercise", package: examplePackage } satisfies Action;
export const open = {
    type: "open_lobby",
    sessionId: "55555555-5555-5555-5555-555555555555",
    settings: {},
} satisfies Action;

export const play = (...actions: Action[]): GameState =>
    actions.reduce((state, action) => step(state, action, NOW).state, initialState);

/** Checks that the action is refused with `code` and that nothing changed. */
export function expectRejected(state: GameState, action: Action, code: RejectionCode) {
    const result = step(state, action, NOW);
    expect(result.events).toEqual([{ type: "rejected", code }]);
    expect(result.state).toBe(state);
}
