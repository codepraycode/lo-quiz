// Who may send in questions, and until when (spec §6.3). Server code only.
import { randomBytes } from "node:crypto";

/** The secret part of a submission link, as long as the database's default. */
export const newSubmissionToken = () => randomBytes(18).toString("hex");

export function submissionsOpen(
    exercise: { status: string; submission_cutoff: string | null },
    now = Date.now(),
): boolean {
    const { status, submission_cutoff: cutoff } = exercise;
    return status === "collecting" && (cutoff === null || now < Date.parse(cutoff));
}

// Cut-offs are typed and shown in Nigerian time, which is always UTC+1. The server's own time
// zone is not the church's.
const OFFSET = "+01:00";
const OFFSET_MS = 60 * 60 * 1000;

/** A `datetime-local` value as a time to store. Empty means no cut-off; undefined, nonsense. */
export function readCutoff(typed: string): string | null | undefined {
    if (typed === "") return null;
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(typed)) return undefined;
    const time = Date.parse(`${typed}:00${OFFSET}`);
    return Number.isNaN(time) ? undefined : new Date(time).toISOString();
}

/** The stored time, back in the form the input takes. */
export const cutoffValue = (stored: string | null) =>
    stored === null ? "" : new Date(Date.parse(stored) + OFFSET_MS).toISOString().slice(0, 16);
