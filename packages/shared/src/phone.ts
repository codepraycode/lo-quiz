import { z } from "zod";

/** The 10-digit national number (spec §2.1). */
const NATIONAL = /^[789][01]\d{8}$/;

/**
 * Turns any accepted way of typing a Nigerian mobile number into E.164
 * (`+2348031234567`). Returns null if it is not one.
 */
export function normalisePhone(input: string): string | null {
    const compact = input.replace(/[\s\-.()[\]]/g, "");

    let national = compact;
    if (compact.startsWith("+234")) national = compact.slice(4);
    else if (compact.startsWith("234") && compact.length === 13) national = compact.slice(3);
    else if (compact.startsWith("0")) national = compact.slice(1);

    return NATIONAL.test(national) ? `+234${national}` : null;
}

export const phoneSchema = z.string().transform((value, ctx) => {
    const phone = normalisePhone(value);
    if (phone === null) {
        ctx.addIssue({ code: "custom", message: "invalid_phone" });
        return z.NEVER;
    }
    return phone;
});
