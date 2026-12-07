"use server";

// Each returns what to tell the admin, or null if it worked.
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin";
import { getChurchName } from "@/lib/church";
import { canMoveQuestion, EXERCISE_FROM, REFUSED_BY_RULE } from "@/lib/review";
import { createClient } from "@/lib/supabase/server";

const NOT_SAVED = "Couldn't save. Check your connection and try again.";
const CHANGED = "This has changed since the page loaded. It has been refreshed.";

const id = z.guid();
const questionStatus = z.enum(["pending", "approved", "rejected"]);

function failed(what: string, error: { message: string }) {
    console.error(`${what} failed:`, error.message);
    return NOT_SAVED;
}

export async function moveQuestion(
    exerciseId: string,
    questionId: string,
    fromStatus: string,
    toStatus: string,
): Promise<string | null> {
    await requireAdmin();
    const exercise = id.parse(exerciseId);
    const question = id.parse(questionId);
    const from = questionStatus.parse(fromStatus);
    const to = questionStatus.parse(toStatus);
    if (!canMoveQuestion(from, to)) return CHANGED;

    const supabase = await createClient();
    // A newly approved question goes to the end.
    let position: number | undefined;
    if (to === "approved") {
        const { data: last, error } = await supabase
            .from("question")
            .select("position")
            .eq("exercise_id", exercise)
            .order("position", { ascending: false, nullsFirst: false })
            .limit(1)
            .maybeSingle();
        if (error) return failed("Finding the last question", error);
        position = (last?.position ?? 0) + 1;
    }

    const { data, error } = await supabase
        .from("question")
        .update({ status: to, ...(position !== undefined && { position }) })
        .eq("id", question)
        .eq("exercise_id", exercise)
        // Only from the status the admin was looking at.
        .eq("status", from)
        .select("id")
        .maybeSingle();

    revalidatePath(`/admin/exercises/${exercise}`);
    if (error?.code === REFUSED_BY_RULE) {
        return "A ready exercise needs at least one approved question. Reopen it first.";
    }
    if (error) return failed("Moving a question", error);
    return data ? null : CHANGED;
}

export async function reorderQuestions(
    exerciseId: string,
    questionIds: string[],
): Promise<string | null> {
    await requireAdmin();
    const exercise = id.parse(exerciseId);
    const ids = z.array(id).max(500).parse(questionIds);

    const supabase = await createClient();
    const { error } = await supabase.rpc("reorder_questions", { exercise, question_ids: ids });

    revalidatePath(`/admin/exercises/${exercise}`);
    if (error?.code === REFUSED_BY_RULE) return CHANGED;
    return error ? failed("Reordering questions", error) : null;
}

export async function setExerciseStatus(
    exerciseId: string,
    status: string,
): Promise<string | null> {
    await requireAdmin();
    const exercise = id.parse(exerciseId);
    const to = z.enum(["ready", "collecting"]).parse(status);

    const supabase = await createClient();
    if (to === "ready" && (await getChurchName(supabase)) === null) {
        return "Set the church name first, on the Church page.";
    }
    const { data, error } = await supabase
        .from("exercise")
        .update({ status: to })
        .eq("id", exercise)
        .in("status", [...EXERCISE_FROM[to]])
        .select("id")
        .maybeSingle();

    revalidatePath("/admin");
    revalidatePath(`/admin/exercises/${exercise}`);
    if (error?.code === REFUSED_BY_RULE) return "Approve at least one question first.";
    if (error) return failed("Changing an exercise's status", error);
    return data ? null : CHANGED;
}
