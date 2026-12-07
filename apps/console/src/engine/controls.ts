import { closeQuestion, getReady, session } from "./question-cycle";
import { reject } from "./reject";
import type { Action, GameState, Session, Step } from "./types";

type ControlAction = Extract<
    Action,
    { type: "pause" | "resume" | "skip" | "end" | "results_received" }
>;

/** The runs, with the open one marked so that it is never scored. */
const skipLatest = ({ runs }: Session) =>
    runs.map((run, i) => (i === runs.length - 1 ? { ...run, skipped: true } : run));

/** The host's pause, resume, skip and end, and the cloud's receipt (spec §3). */
export function control(state: GameState, action: ControlAction, now: number): Step {
    if (state.phase === "idle" || state.phase === "loaded") return reject(state, "wrong_state");

    if (action.type === "results_received") {
        if (state.phase !== "ended") return reject(state, "wrong_state");
        return {
            state: { ...session(state), phase: "submitted", endedAt: state.endedAt },
            events: [{ type: "results_submitted" }],
        };
    }
    if (state.phase === "ended" || state.phase === "submitted") {
        return reject(state, "session_ended");
    }

    switch (action.type) {
        case "pause":
            if (state.phase !== "lobby" && state.phase !== "question_closed") {
                return reject(state, "wrong_state");
            }
            return {
                state: { ...session(state), phase: "paused", resumeTo: state.phase },
                events: [{ type: "paused" }],
            };
        case "resume":
            if (state.phase !== "paused") return reject(state, "wrong_state");
            // Only after a crash: count down to the question again.
            if (state.resumeTo === "question_ready") {
                const ready = getReady(state, now);
                return { state: ready.state, events: [{ type: "resumed" }, ...ready.events] };
            }
            return {
                state:
                    state.resumeTo === "lobby"
                        ? { ...session(state), phase: "lobby" }
                        : // Counting from now restarts the autopilot delay.
                          { ...session(state), phase: "question_closed", closedAt: now },
                events: [{ type: "resumed" }],
            };
        case "skip":
            if (state.phase !== "question_open") return reject(state, "wrong_state");
            return closeQuestion({ ...state, runs: skipLatest(state) }, now);
        case "end": {
            // A question cut short by the end counts as skipped. The dashboard confirms first.
            const runs = state.phase === "question_open" ? skipLatest(state) : state.runs;
            return {
                state: { ...session(state), runs, phase: "ended", endedAt: now },
                events: [{ type: "game_ended" }],
            };
        }
    }
}
