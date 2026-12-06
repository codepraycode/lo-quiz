import { z } from "zod";

// Letters of any script (with their tone marks), space, hyphen, apostrophe, full stop.
const ALLOWED = /^[\p{L}\p{M} '.-]+$/u;

/**
 * Trims, collapses spaces and checks a full name (spec §2.1).
 * Returns null if it is not acceptable.
 */
export function normaliseName(input: string): string | null {
    const name = input
        .normalize("NFC")
        // Phone keyboards often type a curly apostrophe: treat it as a plain one.
        .replace(/’/g, "'")
        .trim()
        .replace(/\s+/g, " ");

    const length = [...name].length;
    if (length < 2 || length > 60) return null;
    if (!ALLOWED.test(name) || !/\p{L}/u.test(name)) return null;
    return name;
}

export const fullNameSchema = z.string().transform((value, ctx) => {
    const name = normaliseName(value);
    if (name === null) {
        ctx.addIssue({ code: "custom", message: "invalid_name" });
        return z.NEVER;
    }
    return name;
});
