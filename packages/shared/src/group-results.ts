import { QUESTION_TYPE_RULES, type QuestionType } from "./question";
import { denseRank } from "./ranking";
import { groupScore, totalScore } from "./scoring";

/** A question run that has finished, with what is needed to score it. */
export type FinishedRun = {
    type: QuestionType;
    correctIndex: number | null;
    skipped: boolean;
    /** Participant id → group index, as they were when the question opened. */
    eligible: Readonly<Record<string, number>>;
    answers: Readonly<Record<string, { option: number }>>;
};

export type GroupResult = {
    groupIndex: number;
    /** One per run, in order. null: not scored, or the group had no eligible members. */
    perQuestion: (number | null)[];
    /** Not rounded: round only for display. */
    total: number;
    position: number;
};

function scoresFor(run: FinishedRun, groupCount: number): (number | null)[] {
    const scored = QUESTION_TYPE_RULES[run.type].scored && !run.skipped;

    return Array.from({ length: groupCount }, (_, groupIndex) => {
        if (!scored) return null;
        const members = Object.keys(run.eligible).filter((id) => run.eligible[id] === groupIndex);
        const correct = members.filter((id) => run.answers[id]?.option === run.correctIndex);
        return groupScore(correct.length, members.length);
    });
}

/**
 * Every group's scores, total and place (spec §2.6), best first.
 * Groups that share a place stay in group order.
 * The laptop and the cloud both use this, so their numbers can't differ.
 */
export function groupResults(groupCount: number, runs: readonly FinishedRun[]): GroupResult[] {
    const scores = runs.map((run) => scoresFor(run, groupCount));
    const results = Array.from({ length: groupCount }, (_, groupIndex) => {
        const perQuestion = scores.map((byGroup) => byGroup[groupIndex] ?? null);
        return { groupIndex, perQuestion, total: totalScore(perQuestion) };
    });

    return denseRank(results, (result) => result.total).map(({ item, position }) => ({
        ...item,
        // A total is always a number, so every group has a place.
        position: position as number,
    }));
}
