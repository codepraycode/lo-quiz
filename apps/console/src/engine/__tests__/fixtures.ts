import { expect } from "bun:test";
import { initialState, step } from "../step";
import type { Action, GameState, RejectionCode, SessionPhase } from "../types";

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

type Register = Extract<Action, { type: "register" }>;

// Made-up numbers: 08030000001, 08030000002, …
export const join = (n: number, changes: Partial<Register> = {}): Register => ({
    type: "register",
    participantId: `00000000-0000-0000-0000-${String(n).padStart(12, "0")}`,
    sessionToken: `token-${n}`,
    fullName: "Ada Obi",
    phone: `0803000${String(n).padStart(4, "0")}`,
    ...changes,
});

export const lobby = (settings: object = {}) => play(load, { ...open, settings });

export const after = (state: GameState, action: Action) => step(state, action, NOW).state;

// Later tasks reach these phases by playing. Until then, set the phase directly.
export const inPhase = (state: GameState, phase: SessionPhase) =>
    ({
        ...state,
        phase,
        // Only read when paused.
        resumeTo: state.phase === "lobby" ? "lobby" : "question_closed",
    }) as GameState;

export function people(state: GameState) {
    if (state.phase === "idle" || state.phase === "loaded") throw new Error("No session");
    return state.participants;
}
