// Where question pictures live in the `question-images` bucket, and how a browser sends one
// there (spec §6.3). Used by the question editor, and later by the submission page.
import { z } from "zod";

export const IMAGE_BUCKET = "question-images";

/** A new name each time, so replacing a picture never changes one a laptop is fetching. */
export const newImagePath = (exerciseId: string) => `${exerciseId}/${crypto.randomUUID()}.jpg`;

/** Whether a path sent by a browser is one `newImagePath` could have made for this exercise. */
export function isImagePathFor(exerciseId: string, path: string): boolean {
    const [folder, file, ...more] = path.split("/");
    return (
        folder === exerciseId &&
        more.length === 0 &&
        file?.endsWith(".jpg") === true &&
        z.guid().safeParse(file.slice(0, -".jpg".length)).success
    );
}

/** Sends a shrunk picture straight to storage. false if it didn't get there. */
export async function uploadImage(signedUrl: string, picture: Blob): Promise<boolean> {
    try {
        const response = await fetch(signedUrl, {
            method: "PUT",
            headers: { "Content-Type": "image/jpeg" },
            body: picture,
        });
        return response.ok;
    } catch {
        return false;
    }
}
