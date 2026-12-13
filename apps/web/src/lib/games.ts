// Played games whose results have reached the cloud, as the admin pages list them. No database
// access here, so it can be tested.
import { z } from "zod";

export type Game = {
    sessionId: string;
    exerciseId: string;
    title: string;
    /** The exercise's date, "2026-12-13". */
    date: string;
    /** When the game started, as the database gives it. */
    startedAt: string;
    /** How the results arrived. */
    source: "console" | "file";
    /** People who took part, not counting any the host removed. */
    people: number;
};

const peopleSchema = z.object({ participants: z.array(z.object({ removed: z.boolean() })) });

/** How many people took part in a stored results record; 0 if it can't be read. */
export function peopleIn(payload: unknown): number {
    const parsed = peopleSchema.safeParse(payload);
    return parsed.success ? parsed.data.participants.filter((p) => !p.removed).length : 0;
}

/** "1 game", "3 games". */
export const gamesText = (count: number) => (count === 1 ? "1 game" : `${count} games`);

/** How many games each exercise has, by exercise id. */
export function countByExercise(games: readonly { exerciseId: string }[]): Map<string, number> {
    const counts = new Map<string, number>();
    for (const { exerciseId } of games) counts.set(exerciseId, (counts.get(exerciseId) ?? 0) + 1);
    return counts;
}
