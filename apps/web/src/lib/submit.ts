// A teacher sending in a question (spec §6.3). Server code only. Anyone on the internet can
// call this, so everything that arrives is checked, and storage is passed in so tests need none.
import { randomBytes } from "node:crypto";
import { fullNameSchema, phoneSchema } from "@lo-quiz/shared";
import { z } from "zod";
import { hashCredential } from "./credential";
import { isImagePathFor } from "./question-image";
import {
    checkQuestion,
    type QuestionValues,
    questionValuesSchema,
    toQuestionRow,
    toQuestionValues,
} from "./questions";
import { submissionsOpen } from "./submissions";

/** Said for a link that is wrong, replaced or shut, so guessing learns nothing. */
export const CLOSED = "This link isn't taking questions. Ask for a new one.";

/** Spec §6.3. The first is per teacher, by phone number; the others are per link. */
export const LIMITS = {
    perTeacher: 50,
    question: { perMinute: 10, perDay: 150 },
    upload: { perMinute: 10, perDay: 100 },
};
export type Kind = "question" | "upload";

const TOO_FAST = "Too much is arriving at once. Wait a minute, then try again.";
const TOO_MANY = `You've sent ${LIMITS.perTeacher} questions for this exercise, the most one teacher can.`;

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

/** One of a teacher's questions: its id, and the hash of the key their browser holds. */
export type Claim = { id: string; hash: string };

export type SubmissionStore = {
    findExercise: (
        token: string,
    ) => Promise<{ id: string; status: string; submission_cutoff: string | null } | null>;
    /** The new question's id, or null if it couldn't be saved. */
    add: (row: SubmissionRow) => Promise<string | null>;
    removeImage: (path: string) => Promise<void>;
    /** How many questions this phone number has sent for this exercise, reviewed ones too. */
    countFrom: (exerciseId: string, phone: string) => Promise<number>;
    /** Counts one against the link. false if it has had its share for now. */
    takeSlot: (link: string, kind: Kind) => Promise<boolean>;
    /** The bot check. Always true while it is switched off. */
    isPerson: (proof: unknown) => Promise<boolean>;
    /** Those of the claimed questions that exist in this exercise and are still pending. */
    findPending: (
        exerciseId: string,
        claims: Claim[],
    ) => Promise<(Claim & { image_path: string | null; row: unknown })[]>;
    /** Changes one only while it is still pending and the hash matches. false if it didn't. */
    change: (
        exerciseId: string,
        claim: Claim,
        values: ReturnType<typeof toQuestionRow> & { image_path?: string | null },
    ) => Promise<boolean>;
    imageLink: (path: string) => Promise<string | null>;
};

/** The exercise this link may add questions to now, or null. */
export async function openExercise(token: unknown, store: Pick<SubmissionStore, "findExercise">) {
    const parsed = tokenSchema.safeParse(token);
    const exercise = parsed.success ? await store.findExercise(parsed.data) : null;
    return exercise && submissionsOpen(exercise) ? exercise : null;
}

/** The exercise to send a picture to, if the link is open and not over its limit. */
export async function allowUpload(
    token: unknown,
    store: Pick<SubmissionStore, "findExercise" | "takeSlot">,
) {
    const exercise = await openExercise(token, store);
    const allowed = exercise && (await store.takeSlot(String(token), "upload"));
    return allowed ? exercise : null;
}

/** The question and picture as sent, checked. A string says what is wrong. */
function checkContent(exerciseId: string, question: unknown, picture: unknown) {
    const values = questionValuesSchema.safeParse(question);
    const checked = values.success ? checkQuestion(values.data).question : null;
    if (!checked) return "Check the question and try again.";

    // Left out means "as it was"; null means none.
    const path = z.string().nullable().optional().safeParse(picture);
    if (!path.success || (path.data && !isImagePathFor(exerciseId, path.data))) {
        return "Choose the picture again.";
    }
    return { row: toQuestionRow(checked), path: path.data };
}

export type Submitted =
    /** `editKey` is the only copy: the teacher's browser keeps it. */
    { ok: true; id: string; editKey: string } | { ok: false; problem: string };

export async function receiveSubmission(
    input: {
        token: unknown;
        submitter: unknown;
        question: unknown;
        picture: unknown;
        proof?: unknown;
    },
    store: SubmissionStore,
): Promise<Submitted> {
    const refuse = (problem: string) => ({ ok: false as const, problem });

    const exercise = await openExercise(input.token, store);
    if (!exercise) return refuse(CLOSED);

    const submitter = submitterSchema.safeParse(input.submitter);
    if (!submitter.success) return refuse("Check your name and phone number.");

    const content = checkContent(exercise.id, input.question, input.picture);
    if (typeof content === "string") return refuse(content);
    const path = content.path ?? null;
    // From here a refusal also throws away the picture that was uploaded for it.
    const drop = async (problem: string) => {
        if (path) await store.removeImage(path);
        return refuse(problem);
    };

    if (!(await store.isPerson(input.proof))) {
        return drop("The check that you're not a robot failed. Try again.");
    }
    if ((await store.countFrom(exercise.id, submitter.data.phone)) >= LIMITS.perTeacher) {
        return drop(TOO_MANY);
    }
    // Last, so that only what would be saved uses up the link's share.
    if (!(await store.takeSlot(String(input.token), "question"))) return drop(TOO_FAST);

    const editKey = randomBytes(32).toString("base64url");
    const id = await store.add({
        ...content.row,
        exercise_id: exercise.id,
        status: "pending",
        submitter_name: submitter.data.name,
        submitter_phone: submitter.data.phone,
        edit_key_hash: hashCredential(editKey),
        image_path: path,
    });
    if (id === null) return drop("Couldn't send it. Check your connection and try again.");
    return { ok: true, id, editKey };
}

const keySchema = z.object({ id: z.guid(), editKey: z.string().min(1).max(100) });
const claim = ({ id, editKey }: z.infer<typeof keySchema>): Claim => ({
    id,
    hash: hashCredential(editKey),
});

export type OwnQuestion = { id: string; values: QuestionValues; imageUrl: string | null };

/** The pending questions these keys open. Anything else is left out without saying why. */
export async function ownQuestions(
    input: { token: unknown; keys: unknown },
    store: SubmissionStore,
): Promise<OwnQuestion[]> {
    const exercise = await openExercise(input.token, store);
    const keys = z.array(keySchema).max(200).safeParse(input.keys);
    if (!exercise || !keys.success || keys.data.length === 0) return [];

    const claims = keys.data.map(claim);
    const found = await store.findPending(exercise.id, claims);
    // Knowing a question's id is not enough: its own key must match.
    const owned = found.filter((q) => claims.some((c) => c.id === q.id && c.hash === q.hash));
    return Promise.all(
        owned.map(async (q) => ({
            id: q.id,
            values: toQuestionValues(q.row),
            imageUrl: q.image_path ? await store.imageLink(q.image_path) : null,
        })),
    );
}

const GONE = "This question can't be changed any more. An admin may have reviewed it.";

/** Changes a teacher's own pending question. Returns what went wrong, or null. */
export async function changeSubmission(
    input: { token: unknown; key: unknown; question: unknown; picture: unknown },
    store: SubmissionStore,
): Promise<string | null> {
    const exercise = await openExercise(input.token, store);
    if (!exercise) return CLOSED;
    const key = keySchema.safeParse(input.key);
    if (!key.success) return GONE;
    const content = checkContent(exercise.id, input.question, input.picture);
    if (typeof content === "string") return content;

    const { row, path } = content;
    const mine = claim(key.data);
    const [before] = await store.findPending(exercise.id, [mine]);
    const changed =
        before?.hash === mine.hash &&
        (await store.change(exercise.id, mine, {
            ...row,
            ...(path !== undefined && { image_path: path }),
        }));
    if (!changed) {
        if (path) await store.removeImage(path);
        return GONE;
    }
    if (path !== undefined && before.image_path && before.image_path !== path) {
        await store.removeImage(before.image_path);
    }
    return null;
}
