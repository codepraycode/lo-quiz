// Crash recovery (spec §3). The server, on starting up with a saved game:
//   1. state = replay(saved)
//   2. step(state, { type: "recover" }, now), and saves it like any other action.

import { session } from "./question-cycle";
import { reject } from "./reject";
import { initialState, step } from "./step";
import type { Action, GameState, Step } from "./types";

/** An accepted action and the time it was given to the engine. */
export type SavedAction = { action: Action; at: number };

/** Runs saved actions again. The engine is pure, so this gives the state they gave before. */
export function replay(saved: readonly SavedAction[]): GameState {
    return saved.reduce((state, { action, at }, index) => {
        const result = step(state, action, at);
        const [first] = result.events;
        // Only accepted actions are saved, so this means the log can't be trusted.
        if (first?.type === "rejected") {
            throw new Error(`Saved action ${index} (${action.type}) was refused: ${first.code}`);
        }
        return result.state;
    }, initialState);
}

/** Brings a game back paused, so the host decides when it goes on. */
export function recover(state: GameState): Step {
    const recovered = (next: GameState): Step => ({
        state: next,
        events: [{ type: "recovered" }],
    });

    switch (state.phase) {
        case "lobby":
        case "question_closed":
            return recovered({ ...session(state), phase: "paused", resumeTo: state.phase });
        case "question_ready":
            return recovered({ ...session(state), phase: "paused", resumeTo: "question_ready" });
        case "question_open":
            // The interrupted question is asked again: its run and answers are dropped.
            return recovered({
                ...session(state),
                runs: state.runs.slice(0, -1),
                phase: "paused",
                resumeTo: "question_ready",
            });
        default:
            // No game under way, or already paused: nothing to do, so nothing to save.
            return reject(state, "wrong_state");
    }
}
