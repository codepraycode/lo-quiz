"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin";
import { deleteGame } from "@/lib/delete-game";
import { createClient } from "@/lib/supabase/server";

/** Can't be undone. Returns a problem to show, or null when the game is gone. */
export async function deleteGameResults(
    exerciseId: string,
    sessionId: string,
): Promise<string | null> {
    await requireAdmin();
    const ids = z.tuple([z.guid(), z.guid()]).safeParse([exerciseId, sessionId]);
    if (!ids.success) return "That game can't be found.";

    try {
        const removed = await deleteGame(await createClient(), ids.data[0], ids.data[1]);
        if (!removed)
            return "That game can't be deleted. It may already be gone, or still be live.";
    } catch (error) {
        console.error("Deleting a game's results failed:", error);
        return "Couldn't delete it. Check your connection and try again.";
    }
    revalidatePath(`/admin/exercises/${ids.data[0]}/results`);
    return null;
}
