"use server";

// Each returns what to tell the admin, or null if it worked.
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin";
import { newSubmissionToken, readCutoff } from "@/lib/submissions";
import { createClient } from "@/lib/supabase/server";

async function change(
    exerciseId: string,
    values: { submission_token?: string; submission_cutoff?: string | null },
): Promise<string | null> {
    const id = z.guid().parse(exerciseId);
    const supabase = await createClient();
    const { data, error } = await supabase
        .from("exercise")
        .update(values)
        .eq("id", id)
        .select("id")
        .maybeSingle();

    revalidatePath(`/admin/exercises/${id}`);
    if (error) console.error("Changing a submission link failed:", error.message);
    if (error) return "Couldn't save. Check your connection and try again.";
    return data ? null : "This exercise no longer exists.";
}

/** The old link stops working at once. */
export async function replaceSubmissionLink(exerciseId: string): Promise<string | null> {
    await requireAdmin();
    return change(exerciseId, { submission_token: newSubmissionToken() });
}

export async function saveCutoff(exerciseId: string, typed: string): Promise<string | null> {
    await requireAdmin();
    const cutoff = readCutoff(z.string().max(40).parse(typed));
    if (cutoff === undefined) return "Enter a date and a time, or leave it empty.";
    return change(exerciseId, { submission_cutoff: cutoff });
}
