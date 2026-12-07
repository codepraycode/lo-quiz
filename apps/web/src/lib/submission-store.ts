// The database and storage behind submissions. Server code only: it uses the service key.
import { IMAGE_BUCKET } from "./question-image";
import { LIMITS, type SubmissionStore } from "./submit";
import { createServiceClient } from "./supabase/service";
import { passesTurnstile, turnstileKeys } from "./turnstile";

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
    async countFrom(exerciseId, phone) {
        const { count, error } = await createServiceClient()
            .from("question")
            .select("id", { count: "exact", head: true })
            .eq("exercise_id", exerciseId)
            .eq("submitter_phone", phone);
        if (error || count === null) {
            throw new Error(`Couldn't count a teacher's questions: ${error?.message}`);
        }
        return count;
    },
    async takeSlot(link, kind) {
        const { data, error } = await createServiceClient().rpc("take_submission_slot", {
            p_link: link,
            p_kind: kind,
            p_per_minute: LIMITS[kind].perMinute,
            p_per_day: LIMITS[kind].perDay,
        });
        // If it can't be counted it isn't let through.
        if (error) console.error("Counting a submission failed:", error.message);
        return data === true;
    },
    async isPerson(proof) {
        const keys = turnstileKeys();
        return keys ? passesTurnstile(keys.secret, proof) : true;
    },
    async findPending(exerciseId, claims) {
        const { data, error } = await createServiceClient()
            .from("question")
            .select(
                "id, edit_key_hash, image_path, type, category, prompt, options, correct_index, time_limit_s, bible_ref",
            )
            .eq("exercise_id", exerciseId)
            .eq("status", "pending")
            .in(
                "id",
                claims.map((c) => c.id),
            )
            .in(
                "edit_key_hash",
                claims.map((c) => c.hash),
            )
            .order("created_at");
        if (error) throw new Error(`Couldn't load a teacher's questions: ${error.message}`);
        return data.map((row) => ({
            id: row.id,
            hash: row.edit_key_hash ?? "",
            image_path: row.image_path,
            row,
        }));
    },
    async change(exerciseId, claim, values) {
        const { data, error } = await createServiceClient()
            .from("question")
            .update(values)
            .eq("id", claim.id)
            .eq("exercise_id", exerciseId)
            .eq("edit_key_hash", claim.hash)
            // Approved in the meantime: leave it alone.
            .eq("status", "pending")
            .select("id")
            .maybeSingle();
        if (error) console.error("Changing a submitted question failed:", error.message);
        return Boolean(data);
    },
    async imageLink(path) {
        const { data } = await createServiceClient()
            .storage.from(IMAGE_BUCKET)
            .createSignedUrl(path, 3600);
        return data?.signedUrl ?? null;
    },
    async removeImage(path) {
        const { error } = await createServiceClient().storage.from(IMAGE_BUCKET).remove([path]);
        if (error) console.error("Removing a picture failed:", error.message);
    },
};
