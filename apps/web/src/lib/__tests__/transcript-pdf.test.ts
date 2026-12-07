import { describe, expect, test } from "bun:test";
import { join } from "node:path";
import type { Transcript } from "../transcript";

// The font is found from the app's folder, as it is when the app runs.
const root = process.cwd();
process.chdir(join(import.meta.dir, "../../.."));
const { transcriptPdf } = await import("../transcript-pdf");

const transcript: Transcript = {
    churchName: "Test Parish",
    title: "Faith and Works",
    details: [["Date", "13 Dec 2026"]],
    best: ["Ọlá Adébáyọ̀"],
    classAverage: 66.67,
    participants: [
        {
            position: 1,
            name: "Ọlá Adébáyọ̀",
            phone: "+2348030000001",
            group: "Faith",
            correct: 2,
            eligible: 3,
            percentage: 66.67,
        },
    ],
    groups: [{ position: 1, name: "Faith", total: "0.67" }],
};

describe("the transcript PDF", () => {
    test("is made, with the bundled font", async () => {
        const file = await transcriptPdf(transcript);
        process.chdir(root);

        expect(file.subarray(0, 5).toString()).toBe("%PDF-");
        expect(file.toString("latin1")).toContain("NotoSans");
    });
});
