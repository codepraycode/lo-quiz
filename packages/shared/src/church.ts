import { z } from "zod";
import { cleanText, fits } from "./text";

export const CHURCH_NAME_LENGTH = 80;

/** Set on the admin dashboard, and required before an exercise can be marked ready. */
export const churchNameSchema = cleanText.pipe(
    z
        .string()
        .min(1, "Enter the church name")
        .refine(fits(CHURCH_NAME_LENGTH), `Use ${CHURCH_NAME_LENGTH} characters or fewer`),
);
