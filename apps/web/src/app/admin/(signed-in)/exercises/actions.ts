"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin";
import {
    type ExerciseErrors,
    type ExerciseValues,
    readExerciseForm,
    toRow,
    toValues,
} from "@/lib/exercises";
import { createClient } from "@/lib/supabase/server";

export type ExerciseFormState = {
    values: ExerciseValues;
    errors: ExerciseErrors;
    problem: string | null;
    saved: boolean;
};

const NOT_SAVED = "Couldn't save. Check your connection and try again.";

export async function createExercise(
    _previous: ExerciseFormState,
    form: FormData,
): Promise<ExerciseFormState> {
    const admin = await requireAdmin();
    const { values, details, errors } = readExerciseForm(form);
    if (!details) return { values, errors, problem: null, saved: false };

    const supabase = await createClient();
    const { data, error } = await supabase
        .from("exercise")
        .insert({ ...toRow(details), created_by: admin.id })
        .select("id")
        .single();
    if (error) {
        console.error("Creating an exercise failed:", error.message);
        return { values, errors: {}, problem: NOT_SAVED, saved: false };
    }

    revalidatePath("/admin");
    redirect(`/admin/exercises/${data.id}`);
}

export async function updateExercise(
    id: string,
    _previous: ExerciseFormState,
    form: FormData,
): Promise<ExerciseFormState> {
    await requireAdmin();
    const { values, details, errors } = readExerciseForm(form);
    if (!details) return { values, errors, problem: null, saved: false };

    // The id comes from the browser, like the rest of the request.
    const exerciseId = z.guid().parse(id);
    const supabase = await createClient();
    const { data, error } = await supabase
        .from("exercise")
        .update(toRow(details))
        .eq("id", exerciseId)
        .select("*")
        .maybeSingle();
    if (error || !data) {
        if (error) console.error("Saving an exercise failed:", error.message);
        const problem = error ? NOT_SAVED : "This exercise no longer exists.";
        return { values, errors: {}, problem, saved: false };
    }

    revalidatePath("/admin");
    revalidatePath(`/admin/exercises/${exerciseId}`);
    // Show the values as stored, with spaces trimmed.
    return { values: toValues(data), errors: {}, problem: null, saved: true };
}
