"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin";
import { checkQuestion, questionValuesSchema, toQuestionRow } from "@/lib/questions";
import { createClient } from "@/lib/supabase/server";

const NOT_SAVED = "Couldn't save. Check your connection and try again.";

/** Adds a question, or changes one. Returns what went wrong, or null. */
export async function saveQuestion(
    exerciseId: string,
    questionId: string | null,
    input: unknown,
): Promise<string | null> {
    await requireAdmin();

    // All of this comes from the browser.
    const exercise = z.guid().parse(exerciseId);
    const id = z.guid().nullable().parse(questionId);
    const { question } = checkQuestion(questionValuesSchema.parse(input));
    // The form checks the same rules first, so only a stale or altered page gets here.
    if (!question) return "Check the question and try again.";

    const supabase = await createClient();
    const row = toQuestionRow(question);

    if (id) {
        const { data, error } = await supabase
            .from("question")
            .update(row)
            .eq("id", id)
            .eq("exercise_id", exercise)
            .select("id")
            .maybeSingle();
        if (error) {
            console.error("Saving a question failed:", error.message);
            return NOT_SAVED;
        }
        if (!data) return "This question no longer exists.";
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
        if (error) {
            console.error("Adding a question failed:", error.message);
            return NOT_SAVED;
        }
    }

    revalidatePath(`/admin/exercises/${exercise}`);
    return null;
}
