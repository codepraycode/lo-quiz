"use server";

import { requireAdmin } from "@/lib/admin";
import { checkRecord, storeResults } from "@/lib/results";
import { storeIn } from "@/lib/results-store";
import { createServiceClient } from "@/lib/supabase/service";

export type UploadState = {
    ok: boolean;
    message: string;
    /** Where to see what was just received. */
    exerciseId?: string;
} | null;

const failed = (message: string) => ({ ok: false, message });

/** A results file saved on a laptop (spec §5.4): the same checks as an upload from it. */
export async function uploadResults(_: UploadState, form: FormData): Promise<UploadState> {
    await requireAdmin();

    const file = form.get("file");
    if (!(file instanceof File) || file.size === 0) return failed("Choose a results file.");
    let input: unknown;
    try {
        input = JSON.parse(await file.text());
    } catch {
        return failed("That file can't be read.");
    }

    const checked = checkRecord(input);
    if (!checked.ok) return failed(messageOf(checked.answer));
    const { record } = checked;

    try {
        // Records from revoked laptops are refused, however they arrive.
        const device = record.deviceId
            ? await createServiceClient()
                  .from("device")
                  .select("status")
                  .eq("id", record.deviceId)
                  .maybeSingle()
            : null;
        if (device?.error) throw new Error(device.error.message);
        if (!record.deviceId || !device?.data) {
            return failed("These results don't come from a laptop activated here.");
        }
        if (device.data.status !== "active") {
            return failed("The laptop that played this game has been revoked.");
        }

        const answer = await storeResults(record, record.deviceId, storeIn("file"));
        if (!answer.body.ok) return failed(messageOf(answer));
        const people = record.participants.length;
        const questions = record.questions.length;
        return {
            ok: true,
            exerciseId: record.exerciseId,
            message: `Received: ${people} ${people === 1 ? "person" : "people"}, ${questions} ${questions === 1 ? "question" : "questions"}.`,
        };
    } catch (error) {
        console.error("Uploading a results file failed:", error);
        return failed("Something went wrong. Try again.");
    }
}

const messageOf = (answer: { body: { ok: boolean; message?: string } }) =>
    answer.body.message ?? "Something went wrong.";
