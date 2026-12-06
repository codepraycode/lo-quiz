import { roundForDisplay } from "./scoring";

/**
 * Dense ranking on the displayed value: 1, 2, 2, 3 (spec §2.6 and §2.7).
 * Items whose value is null are unranked and come last.
 */
export function denseRank<T>(
    items: readonly T[],
    valueFor: (item: T) => number | null,
): { item: T; position: number | null }[] {
    const scored = items.map((item) => {
        const value = valueFor(item);
        return { item, shown: value === null ? null : roundForDisplay(value) };
    });
    scored.sort((a, b) => (b.shown ?? -Infinity) - (a.shown ?? -Infinity));

    let position = 0;
    let previous: number | null = null;
    return scored.map(({ item, shown }) => {
        if (shown === null) return { item, position: null };
        if (shown !== previous) position += 1;
        previous = shown;
        return { item, position };
    });
}
