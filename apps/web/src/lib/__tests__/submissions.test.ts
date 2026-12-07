import { describe, expect, test } from "bun:test";
import { cutoffValue, newSubmissionToken, readCutoff, submissionsOpen } from "../submissions";

const NOW = Date.parse("2026-12-10T12:00:00Z");
const exercise = (status: string, cutoff: string | null = null) => ({
    status,
    submission_cutoff: cutoff,
});

describe("sending in questions", () => {
    test("is open only while collecting", () => {
        expect(submissionsOpen(exercise("collecting"), NOW)).toBe(true);
        for (const status of ["draft", "ready", "played", "archived"]) {
            expect(submissionsOpen(exercise(status), NOW)).toBe(false);
        }
    });

    test("closes at the cut-off", () => {
        const at = (cutoff: string) => submissionsOpen(exercise("collecting", cutoff), NOW);
        expect(at("2026-12-10T12:00:01+00:00")).toBe(true);
        expect(at("2026-12-10T12:00:00+00:00")).toBe(false);
    });

    test("reads and shows the cut-off in Nigerian time", () => {
        expect(readCutoff("2026-12-12T18:00")).toBe("2026-12-12T17:00:00.000Z");
        expect(cutoffValue("2026-12-12T17:00:00+00:00")).toBe("2026-12-12T18:00");
        expect(readCutoff("")).toBeNull();
        expect(cutoffValue(null)).toBe("");
        expect(readCutoff("soon")).toBeUndefined();
        expect(readCutoff("2026-13-40T99:99")).toBeUndefined();
    });

    test("every link is new and hard to guess", () => {
        expect(newSubmissionToken()).toMatch(/^[0-9a-f]{36}$/);
        expect(newSubmissionToken()).not.toBe(newSubmissionToken());
    });
});
