"use server";

// Public: no sign-in. The link is the permission, and is checked again on every call.
import { IMAGE_BUCKET, newImagePath } from "@/lib/question-image";
import { submissionStore } from "@/lib/submission-store";
import {
    allowUpload,
    changeSubmission,
    type OwnQuestion,
    ownQuestions,
    receiveSubmission,
    type Submitted,
} from "@/lib/submit";
import { createServiceClient } from "@/lib/supabase/service";

/** Where this browser may send one picture, or null. */
export async function startSubmissionUpload(
    token: string,
): Promise<{ url: string; path: string } | null> {
    const exercise = await allowUpload(token, submissionStore);
    if (!exercise) return null;
    const path = newImagePath(exercise.id);
    const { data, error } = await createServiceClient()
        .storage.from(IMAGE_BUCKET)
        .createSignedUploadUrl(path);
    if (error) console.error("Arranging an upload failed:", error.message);
    return data ? { url: data.signedUrl, path } : null;
}

export async function submitQuestion(
    token: string,
    submitter: unknown,
    question: unknown,
    picture: unknown = null,
    proof: unknown = null,
): Promise<Submitted> {
    return receiveSubmission({ token, submitter, question, picture, proof }, submissionStore);
}

export async function listOwnQuestions(token: string, keys: unknown): Promise<OwnQuestion[]> {
    return ownQuestions({ token, keys }, submissionStore);
}

export async function changeQuestion(
    token: string,
    key: unknown,
    question: unknown,
    picture?: unknown,
): Promise<string | null> {
    return changeSubmission({ token, key, question, picture }, submissionStore);
}
