// A teacher sending in a question (spec §6.3). Server code only. Anyone on the internet can
// call this, so everything that arrives is checked, and storage is passed in so tests need none.
import { randomBytes } from "node:crypto";
import { fullNameSchema, phoneSchema } from "@lo-quiz/shared";
import { z } from "zod";
import { hashCredential } from "./credential";
import { isImagePathFor } from "./question-image";
import { checkQuestion, questionValuesSchema, toQuestionRow } from "./questions";
import { submissionsOpen } from "./submissions";

/** Said for a link that is wrong, replaced or shut, so guessing learns nothing. */
export const CLOSED = "This link isn't taking questions. Ask for a new one.";

export const tokenSchema = z.string().regex(/^[0-9a-f]{16,100}$/);

const submitterSchema = z.object({
    name: z.string().max(200).pipe(fullNameSchema),
    phone: z.string().max(40).pipe(phoneSchema),
});

export type SubmissionRow = ReturnType<typeof toQuestionRow> & {
    exercise_id: string;
    status: "pending";
    submitter_name: string;
    submitter_phone: string;
    edit_key_hash: string;
    image_path: string | null;
};

export type SubmissionStore = {
    findExercise: (
        token: string,
    ) => Promise<{ id: string; status: string; submission_cutoff: string | null } | null>;
    /** The new question's id, or null if it couldn't be saved. */
    add: (row: SubmissionRow) => Promise<string | null>;
    removeImage: (path: string) => Promise<void>;
};

/** The exercise this link may add questions to now, or null. */
export async function openExercise(token: unknown, store: Pick<SubmissionStore, "findExercise">) {
    const parsed = tokenSchema.safeParse(token);
    const exercise = parsed.success ? await store.findExercise(parsed.data) : null;
    return exercise && submissionsOpen(exercise) ? exercise : null;
}

export type Submitted =
    /** `editKey` is the only copy: the teacher's browser keeps it. */
    { ok: true; id: string; editKey: string } | { ok: false; problem: string };

export async function receiveSubmission(
    input: { token: unknown; submitter: unknown; question: unknown; picture: unknown },
    store: SubmissionStore,
): Promise<Submitted> {
    const refuse = (problem: string) => ({ ok: false as const, problem });

    const exercise = await openExercise(input.token, store);
    if (!exercise) return refuse(CLOSED);

    const submitter = submitterSchema.safeParse(input.submitter);
    if (!submitter.success) return refuse("Check your name and phone number.");

    const values = questionValuesSchema.safeParse(input.question);
    const question = values.success ? checkQuestion(values.data).question : null;
    if (!question) return refuse("Check the question and try again.");

    const picture = z.string().nullable().safeParse(input.picture);
    const path = picture.success ? picture.data : null;
    if (!picture.success || (path !== null && !isImagePathFor(exercise.id, path))) {
        return refuse("Choose the picture again.");
    }

    const editKey = randomBytes(32).toString("base64url");
    const id = await store.add({
        ...toQuestionRow(question),
        exercise_id: exercise.id,
        status: "pending",
        submitter_name: submitter.data.name,
        submitter_phone: submitter.data.phone,
        edit_key_hash: hashCredential(editKey),
        image_path: path,
    });
    if (id === null) {
        if (path) await store.removeImage(path);
        return refuse("Couldn't send it. Check your connection and try again.");
    }
    return { ok: true, id, editKey };
}
