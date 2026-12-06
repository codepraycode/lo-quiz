/**
 * A group's score for one question: correct ÷ eligible members (spec §2.6).
 * null means the group had no eligible members (shown as "—", adds 0).
 */
export function groupScore(correct: number, eligible: number): number | null {
    return eligible === 0 ? null : correct / eligible;
}

/** Sum of a group's question scores. Not rounded: round only for display. */
export function totalScore(scores: readonly (number | null)[]): number {
    return scores.reduce<number>((sum, score) => sum + (score ?? 0), 0);
}

/** Two decimals, round half up, after removing floating-point noise. */
export function roundForDisplay(value: number): number {
    const snapped = Number(value.toFixed(9));
    // 8.665 * 100 is 866.4999…, so the product needs snapping too.
    return Math.round(Number((snapped * 100).toFixed(7))) / 100;
}

export function formatScore(value: number | null): string {
    return value === null ? "—" : roundForDisplay(value).toFixed(2);
}

/** Individual result for transcripts only (spec §2.7). null if nothing was eligible. */
export function percentage(correct: number, eligible: number): number | null {
    return eligible === 0 ? null : roundForDisplay((correct / eligible) * 100);
}
