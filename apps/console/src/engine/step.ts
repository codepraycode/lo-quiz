import { exercisePackageSchema, sessionSettingsSchema } from "@lo-quiz/shared";
import { z } from "zod";
import type { Action, GameState, RejectionCode, Step } from "./types";

export const initialState: GameState = { phase: "idle" };

// A rejected action changes nothing: the very same state goes back.
const reject = (state: GameState, code: RejectionCode): Step => ({
    state,
    events: [{ type: "rejected", code }],
});

/**
 * The game engine (spec §3). Pure: no clock, network, disk or randomness.
 * `now` is the laptop's time in milliseconds. Save accepted actions with it, for replay.
 */
export function step(state: GameState, action: Action, _now: number): Step {
    switch (action.type) {
        case "load_exercise": {
            if (state.phase !== "idle") return reject(state, "wrong_state");

            const parsed = exercisePackageSchema.safeParse(action.package);
            if (!parsed.success) return reject(state, "invalid_payload");

            return {
                state: { phase: "loaded", exercise: parsed.data },
                events: [{ type: "exercise_loaded" }],
            };
        }
        case "open_lobby": {
            if (state.phase !== "loaded") return reject(state, "wrong_state");

            const { exercise } = state;
            const sessionId = z.guid().safeParse(action.sessionId);
            const settings = sessionSettingsSchema({
                min: exercise.exercise.groupMin,
                max: exercise.exercise.groupMax,
            }).safeParse(action.settings);
            if (!sessionId.success || !settings.success) return reject(state, "invalid_payload");

            return {
                state: {
                    phase: "lobby",
                    sessionId: sessionId.data,
                    exercise,
                    settings: settings.data,
                    participants: [],
                    runs: [],
                },
                events: [{ type: "lobby_opened" }],
            };
        }
    }
}
