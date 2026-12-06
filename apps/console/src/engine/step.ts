import { exercisePackageSchema, sessionSettingsSchema } from "@lo-quiz/shared";
import { z } from "zod";
import { answer } from "./answer";
import { configure } from "./configure";
import { control } from "./controls";
import { changeGroup } from "./groups";
import { runQuestionCycle } from "./question-cycle";
import { recover } from "./recovery";
import { register } from "./register";
import { reject } from "./reject";
import type { Action, GameState, Step } from "./types";

export const initialState: GameState = { phase: "idle" };

/**
 * The game engine (spec §3). Pure: no clock, network, disk or randomness.
 * `now` is the laptop's time in milliseconds. Save accepted actions with it, for replay.
 */
export function step(state: GameState, action: Action, now: number): Step {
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
        case "register":
            return register(state, action);
        case "choose_group":
        case "move_participant":
        case "remove_participant":
            return changeGroup(state, action);
        case "start":
        case "next":
        case "tick":
            return runQuestionCycle(state, action, now);
        case "answer":
            return answer(state, action, now);
        case "pause":
        case "resume":
        case "skip":
        case "end":
        case "results_received":
            return control(state, action, now);
        case "recover":
            return recover(state);
        case "configure":
            return configure(state, action, now);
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
