// What a standings board needs, worked out once for the TV and the dashboard: each group's
// share of the top score, what it gained on the last question, whether it moved up or down, and
// the two facts worth saying out loud (who leads and by how much, and who climbed most).
// Groups only, never a person.
import { denseRank } from "./ranking";
import { roundForDisplay } from "./scoring";

type Standing = { groupIndex: number; name: string; total: number; position: number };

export type StandingRow = Standing & {
    /** 0 to 1: how close the group is to the top total. */
    share: number;
    /** What it scored on the last question. null: no one was eligible. Left out with no scores. */
    gained: number | null | undefined;
    /** Places climbed since before the last question (negative: fell). null: not known. */
    moved: number | null;
};

export type StandingsView = {
    rows: StandingRow[];
    /** The group(s) in first place, and by how much they are ahead of the next place. */
    lead: { names: string[]; gap: number | null } | null;
    /** The group that climbed the most places, if any climbed. */
    climber: { name: string; places: number } | null;
};

/**
 * `scores` are the last question's scores in group order. With them, each group's place before
 * that question is worked out so the board can show who moved. Before the first question
 * everyone was level, so nobody is said to have moved.
 */
export function standingsView(
    standings: readonly Standing[],
    scores?: readonly (number | null)[],
): StandingsView {
    const top = Math.max(0, ...standings.map((row) => row.total));

    let before = new Map<number, number | null>();
    if (scores) {
        const ranked = denseRank(standings, (row) =>
            roundForDisplay(row.total - (scores[row.groupIndex] ?? 0)),
        );
        const levelBefore = new Set(ranked.map(({ position }) => position)).size <= 1;
        if (!levelBefore) {
            before = new Map(ranked.map(({ item, position }) => [item.groupIndex, position]));
        }
    }

    const rows = standings.map((row): StandingRow => {
        const earlier = before.get(row.groupIndex);
        return {
            ...row,
            share: top > 0 ? Math.max(0, row.total) / top : 0,
            gained: scores ? (scores[row.groupIndex] ?? null) : undefined,
            moved: earlier == null ? null : earlier - row.position,
        };
    });

    const first = rows.filter((row) => row.position === 1);
    const next = rows.find((row) => row.position === 2);
    const lead = first[0]
        ? {
              names: first.map((row) => row.name),
              gap: first.length === 1 && next ? roundForDisplay(first[0].total - next.total) : null,
          }
        : null;

    let climber: StandingsView["climber"] = null;
    for (const row of rows) {
        if (row.moved !== null && row.moved > (climber?.places ?? 0)) {
            climber = { name: row.name, places: row.moved };
        }
    }

    return { rows, lead, climber };
}
