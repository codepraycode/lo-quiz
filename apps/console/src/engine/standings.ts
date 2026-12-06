import { type FinishedRun, type GroupResult, groupResults } from "@lo-quiz/shared";
import type { GameState } from "./types";

/**
 * Group results from the questions that have closed. Worked out from the state each time,
 * so there is no stored score that could drift from the answers.
 */
export function standings(state: GameState): GroupResult[] {
    if (state.phase === "idle" || state.phase === "loaded") return [];

    // The open question stays out, so standings can't hint at the correct answer.
    const closed = state.phase === "question_open" ? state.runs.slice(0, -1) : state.runs;
    const finished = closed.flatMap((run): FinishedRun[] => {
        const question = state.exercise.questions[run.questionIndex];
        if (!question) return [];
        const { type, correctIndex } = question;
        return [{ ...run, type, correctIndex }];
    });
    return groupResults(state.settings.groupCount, finished);
}
