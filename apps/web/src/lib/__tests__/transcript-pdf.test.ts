import { afterAll, describe, expect, test } from "bun:test";
import { join } from "node:path";
import type { Transcript } from "../transcript";

// The font is found from the app's folder, as it is when the app runs.
const root = process.cwd();
process.chdir(join(import.meta.dir, "../../.."));
const { individualPdf, transcriptPdf } = await import("../transcript-pdf");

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

const student = {
    churchName: null,
    title: "Faith and Works",
    details: [] as [string, string][],
    name: "Ọlá Adébáyọ̀",
    phone: "+2348030000001",
    group: "Faith",
    correct: 0,
    eligible: 1,
    percentage: 0,
    position: 3,
    questions: [
        { number: 1, prompt: "Who?", answer: "No answer", correctAnswer: "A. Job", right: false },
    ],
};

describe("transcript PDFs", () => {
    afterAll(() => process.chdir(root));

    test.each([
        ["general", () => transcriptPdf(transcript)],
        ["individual", () => individualPdf(student)],
    ])("the %s one is made, with the bundled font", async (_, make) => {
        const file = await make();

        expect(file.subarray(0, 5).toString()).toBe("%PDF-");
        expect(file.toString("latin1")).toContain("NotoSans");
    });
});
