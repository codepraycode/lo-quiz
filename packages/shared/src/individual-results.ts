// Each student's result, for admin transcripts only (spec §2.7). Never send these to the TV,
// the host screen or a phone.

import type { FinishedRun } from "./group-results";
import { QUESTION_TYPE_RULES } from "./question";
import { denseRank } from "./ranking";
import { percentage, roundForDisplay } from "./scoring";

export type IndividualResult<T> = {
    participant: T;
    correct: number;
    eligible: number;
    /** Two decimals. null if no scored question was open to them. */
    percentage: number | null;
    /** Dense ranking. null without a percentage. */
    position: number | null;
};

export type ClassResults<T> = {
    /** Best first; those sharing a place keep the order given. The unranked come last. */
    results: IndividualResult<T>[];
    /** Everyone in position 1. */
    best: IndividualResult<T>[];
    /** The mean of the percentages, two decimals. null if no one has one. */
    classAverage: number | null;
};

/** Removed participants are left out altogether. */
export function individualResults<T extends { id: string; removed: boolean }>(
    participants: readonly T[],
    runs: readonly FinishedRun[],
): ClassResults<T> {
    const scored = runs.filter((run) => QUESTION_TYPE_RULES[run.type].scored && !run.skipped);
    const marked = participants
        .filter((participant) => !participant.removed)
        .map((participant) => {
            const open = scored.filter((run) => participant.id in run.eligible);
            const right = open.filter(
                (run) => run.answers[participant.id]?.option === run.correctIndex,
            );
            return {
                participant,
                correct: right.length,
                eligible: open.length,
                percentage: percentage(right.length, open.length),
            };
        });

    const results = denseRank(marked, (result) => result.percentage).map(({ item, position }) => ({
        ...item,
        position,
    }));
    const shown = results.flatMap((result) => result.percentage ?? []);
    const sum = shown.reduce((total, value) => total + value, 0);

    return {
        results,
        best: results.filter((result) => result.position === 1),
        classAverage: shown.length === 0 ? null : roundForDisplay(sum / shown.length),
    };
}
