import { ANSWER_GRACE_MS } from "@lo-quiz/shared";
import { closeQuestion } from "./question-cycle";
import { reject } from "./reject";
import type { Action, GameState, QuestionRun, Step } from "./types";

type Answer = Extract<Action, { type: "answer" }>;

/** One answer each, first one counts (spec §2.5). `now` is when the engine received it. */
export function answer(state: GameState, action: Answer, now: number): Step {
    const { participantId, questionIndex, option } = action;

    if (state.phase === "idle" || state.phase === "loaded") return reject(state, "wrong_state");
    if (state.phase === "ended" || state.phase === "submitted") {
        return reject(state, "session_ended");
    }

    const run = state.runs[questionIndex];
    if (!run) return reject(state, "wrong_state");
    // Checked before lateness: a phone re-sending an answer learns that it did arrive.
    if (Object.hasOwn(run.answers, participantId)) return reject(state, "duplicate");
    if (!Object.hasOwn(run.eligible, participantId)) return reject(state, "not_eligible");

    const isCurrent = state.phase === "question_open" && run === state.runs.at(-1);
    if (!isCurrent || now >= run.endsAt + ANSWER_GRACE_MS) return reject(state, "late");

    if (state.exercise.questions[questionIndex]?.options[option] === undefined) {
        return reject(state, "invalid_payload");
    }

    const answered: QuestionRun = {
        ...run,
        answers: { ...run.answers, [participantId]: { option, receivedAt: now } },
    };
    const next = { ...state, runs: [...state.runs.slice(0, -1), answered] };
    const accepted = { type: "answer_accepted", participantId, questionIndex } as const;

    // Only eligible participants can answer, so equal counts mean everyone has.
    if (Object.keys(answered.answers).length < Object.keys(answered.eligible).length) {
        return { state: next, events: [accepted] };
    }
    const closed = closeQuestion(next, now);
    return { state: closed.state, events: [accepted, ...closed.events] };
}
