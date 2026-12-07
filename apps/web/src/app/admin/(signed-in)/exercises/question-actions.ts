"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin";
import { IMAGE_BUCKET, isImagePathFor, newImagePath } from "@/lib/question-image";
import { checkQuestion, questionValuesSchema, toQuestionRow } from "@/lib/questions";
import { createClient } from "@/lib/supabase/server";

const NOT_SAVED = "Couldn't save. Check your connection and try again.";

type Client = Awaited<ReturnType<typeof createClient>>;

/** A file nothing points at any more. Failing to remove it only wastes a little space. */
async function discard(supabase: Client, path: string) {
    const { error } = await supabase.storage.from(IMAGE_BUCKET).remove([path]);
    if (error) console.error("Removing a picture failed:", error.message);
}

/** Where the browser may send one new picture, or null if it can't be arranged. */
export async function startImageUpload(
    exerciseId: string,
): Promise<{ url: string; path: string } | null> {
    await requireAdmin();
    const path = newImagePath(z.guid().parse(exerciseId));
    const supabase = await createClient();
    const { data, error } = await supabase.storage.from(IMAGE_BUCKET).createSignedUploadUrl(path);
    if (error) {
        console.error("Arranging an upload failed:", error.message);
        return null;
    }
    return { url: data.signedUrl, path };
}

/**
 * Adds a question, or changes one. Returns what went wrong, or null.
 * `picture` is the path of a newly uploaded one, null to remove it, or left out to keep it.
 */
export async function saveQuestion(
    exerciseId: string,
    questionId: string | null,
    input: unknown,
    picture?: string | null,
): Promise<string | null> {
    await requireAdmin();

    // All of this comes from the browser.
    const exercise = z.guid().parse(exerciseId);
    const id = z.guid().nullable().parse(questionId);
    const path = z.string().nullable().optional().parse(picture);
    if (path && !isImagePathFor(exercise, path)) return "Choose the picture again.";
    const { question } = checkQuestion(questionValuesSchema.parse(input));
    // The form checks the same rules first, so only a stale or altered page gets here.
    if (!question) return "Check the question and try again.";

    const supabase = await createClient();
    const row = { ...toQuestionRow(question), ...(path !== undefined && { image_path: path }) };
    const notSaved = async (what: string, message: string) => {
        console.error(`${what} failed:`, message);
        if (path) await discard(supabase, path);
        return NOT_SAVED;
    };

    if (id) {
        // What it showed before, to remove once the new one is saved.
        const old = await supabase
            .from("question")
            .select("image_path")
            .eq("id", id)
            .eq("exercise_id", exercise)
            .maybeSingle();
        if (old.error) return notSaved("Reading a question", old.error.message);

        const { data, error } = await supabase
            .from("question")
            .update(row)
            .eq("id", id)
            .eq("exercise_id", exercise)
            .select("id")
            .maybeSingle();
        if (error) return notSaved("Saving a question", error.message);
        if (!data) return "This question no longer exists.";
        const before = old.data?.image_path;
        if (path !== undefined && before && before !== path) await discard(supabase, before);
    } else {
        const { data: last, error: lookup } = await supabase
            .from("question")
            .select("position")
            .eq("exercise_id", exercise)
            .order("position", { ascending: false, nullsFirst: false })
            .limit(1)
            .maybeSingle();
        // An admin's own question needs no review, and goes at the end.
        const { error } = lookup
            ? { error: lookup }
            : await supabase.from("question").insert({
                  ...row,
                  exercise_id: exercise,
                  status: "approved",
                  position: (last?.position ?? 0) + 1,
              });
        if (error) return notSaved("Adding a question", error.message);
    }

    revalidatePath(`/admin/exercises/${exercise}`);
    return null;
}
