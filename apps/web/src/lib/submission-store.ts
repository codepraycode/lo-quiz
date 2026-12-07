// The database and storage behind submissions. Server code only: it uses the service key.
import { IMAGE_BUCKET } from "./question-image";
import type { SubmissionStore } from "./submit";
import { createServiceClient } from "./supabase/service";

/** What a teacher is shown about the exercise. Never its questions. */
const DETAILS =
    "id, status, submission_cutoff, title, exercise_date, lesson_no, lesson_topic, bible_passage, memory_verse";

export async function findByToken(token: string) {
    const { data, error } = await createServiceClient()
        .from("exercise")
        .select(DETAILS)
        .eq("submission_token", token)
        .maybeSingle();
    if (error) throw new Error(`Couldn't look up a submission link: ${error.message}`);
    return data;
}

export const submissionStore: SubmissionStore = {
    findExercise: findByToken,
    async add(row) {
        const { data, error } = await createServiceClient()
            .from("question")
            .insert(row)
            .select("id")
            .single();
        if (error) console.error("Saving a submitted question failed:", error.message);
        return data?.id ?? null;
    },
    async removeImage(path) {
        const { error } = await createServiceClient().storage.from(IMAGE_BUCKET).remove([path]);
        if (error) console.error("Removing a picture failed:", error.message);
    },
};
