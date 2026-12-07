import { ANSWER_GRACE_MS, questionTimeLimitS } from "@lo-quiz/shared";
import { reject } from "./reject";
import type { Action, GameState, QuestionRun, Session, Step } from "./types";

type CycleAction = Extract<Action, { type: "start" | "next" | "tick" }>;

type InSession = Exclude<GameState, { phase: "idle" | "loaded" }>;

// Only what every phase has, so a new phase doesn't inherit the last one's fields.
export const session = ({
    sessionId,
    exercise,
    settings,
    participants,
    runs,
}: InSession): Session => ({
    sessionId,
    exercise,
    settings,
    participants,
    runs,
});

/** Whether the host has started the game. Pausing in the lobby doesn't. */
export const hasStarted = (state: InSession) =>
    state.phase !== "lobby" && !(state.phase === "paused" && state.resumeTo === "lobby");

/** The next question is the one after those already run. */
export function getReady(state: InSession, now: number): Step {
    return {
        state: {
            ...session(state),
            phase: "question_ready",
            opensAt: now + state.settings.getReadyS * 1000,
        },
        events: [{ type: "question_ready", questionIndex: state.runs.length }],
    };
}

function openQuestion(state: InSession, now: number): Step {
    const questionIndex = state.runs.length;
    const question = state.exercise.questions[questionIndex];
    if (!question) return reject(state, "wrong_state");

    // Who may answer is fixed now and never changes (spec §2.5).
    const eligible: Record<string, number> = {};
    for (const { id, removed, groupIndex } of state.participants) {
        if (!removed && groupIndex !== null) eligible[id] = groupIndex;
    }

    const run: QuestionRun = {
        questionIndex,
        openedAt: now,
        endsAt: now + questionTimeLimitS(question.type, question.timeLimitS) * 1000,
        eligible,
        answers: {},
        skipped: false,
        revealMode: state.settings.revealMode,
    };
    return {
        state: { ...session(state), phase: "question_open", runs: [...state.runs, run] },
        events: [{ type: "question_opened", questionIndex }],
    };
}

export function closeQuestion(state: InSession, now: number): Step {
    return {
        state: { ...session(state), phase: "question_closed", closedAt: now },
        events: [{ type: "question_closed", questionIndex: state.runs.length - 1 }],
    };
}

function advance(state: InSession, now: number): Step {
    if (state.runs.length < state.exercise.questions.length) return getReady(state, now);
    return {
        state: { ...session(state), phase: "ended", endedAt: now },
        events: [{ type: "game_ended" }],
    };
}

/**
 * When the server should next send `tick`, or null if no timer is running.
 * Read it from the state after every step, including after a restart.
 */
export function nextTickAt(state: GameState): number | null {
    switch (state.phase) {
        case "question_ready":
            return state.opensAt;
        case "question_open": {
            const run = state.runs.at(-1);
            return run ? run.endsAt + ANSWER_GRACE_MS : null;
        }
        case "question_closed":
            return state.settings.advanceMode === "autopilot"
                ? state.closedAt + state.settings.autopilotDelayS * 1000
                : null;
        default:
            return null;
    }
}

/** Start, next and the timers (spec §3). */
export function runQuestionCycle(state: GameState, action: CycleAction, now: number): Step {
    if (state.phase === "idle" || state.phase === "loaded") return reject(state, "wrong_state");

    switch (action.type) {
        case "start":
            if (state.phase !== "lobby" || state.participants.every((p) => p.removed)) {
                return reject(state, "wrong_state");
            }
            return getReady(state, now);
        case "next":
            if (state.phase !== "question_closed") return reject(state, "wrong_state");
            return advance(state, now);
        case "tick": {
            // A tick with nothing due is refused, so it is never saved.
            const due = nextTickAt(state);
            if (due === null || now < due) return reject(state, "wrong_state");

            if (state.phase === "question_ready") return openQuestion(state, now);
            if (state.phase === "question_open") return closeQuestion(state, now);
            return advance(state, now);
        }
    }
}
