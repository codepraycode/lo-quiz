// Deleting one played game from the cloud, on request (docs/privacy-and-data.md).
import type { createClient } from "./supabase/server";

type Client = Awaited<ReturnType<typeof createClient>>;

/**
 * Removes a game's results: every participant's name and number, every answer, the group results
 * and the saved upload. They all hang off the session row and go with it (`on delete cascade`).
 * A game still being played is never deleted. Returns whether a game was removed.
 */
export async function deleteGame(
    supabase: Client,
    exerciseId: string,
    sessionId: string,
): Promise<boolean> {
    const { data, error } = await supabase
        .from("session")
        .delete()
        .eq("id", sessionId)
        .eq("exercise_id", exerciseId)
        .neq("status", "live")
        .select("id");
    if (error) throw new Error(`Couldn't delete the game: ${error.message}`);
    return data.length > 0;
}
