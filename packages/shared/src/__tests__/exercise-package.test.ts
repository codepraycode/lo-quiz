import { describe, expect, test } from "bun:test";
import { exercisePackageSchema } from "../exercise-package";

const question = {
    id: "33333333-3333-3333-3333-333333333333",
    type: "multiple_choice",
    category: "general",
    prompt: "Who succeeded Moses as leader of Israel?",
    options: ["Aaron", "Joshua"],
    correctIndex: 1,
};

const poll = {
    id: "44444444-4444-4444-4444-444444444444",
    type: "poll",
    category: "application",
    prompt: "Which do you most need to grow in?",
    options: ["Faith", "Love"],
};

const exercise = {
    id: "22222222-2222-2222-2222-222222222222",
    title: "Sample exercise",
    date: "2026-12-06",
    groupMin: 2,
    groupMax: 20,
};

const sample = { packageVersion: 1, exercise, questions: [question, poll], branding: {} };

const accepts = (changes: object) =>
    exercisePackageSchema.safeParse({ ...sample, ...changes }).success;

describe("exercisePackageSchema", () => {
    test("reads a package and fills in what was left out", () => {
        const parsed = exercisePackageSchema.parse(sample);

        expect(parsed.exercise).toMatchObject({ lessonNo: null, memoryVerse: null });
        expect(parsed.branding).toEqual({ churchName: null });
        expect(parsed.questions[0]).toEqual({
            ...question,
            type: "multiple_choice",
            category: "general",
            timeLimitS: null,
            bibleRef: null,
            imageUrl: null,
        });
    });

    test("drops the logos an older file may still carry", () => {
        const parsed = exercisePackageSchema.parse({ ...sample, branding: { logoUrl: "a.png" } });

        expect(parsed.branding).toEqual({ churchName: null });
    });

    test("keeps the playing order and the image links", () => {
        const withImage = { ...poll, imageUrl: "images/poll.webp" };
        const parsed = exercisePackageSchema.parse({ ...sample, questions: [withImage, question] });

        expect(parsed.questions.map((q) => q.id)).toEqual([poll.id, question.id]);
        expect(parsed.questions[0]?.imageUrl).toBe("images/poll.webp");
    });

    test("accepts its own output, so a saved package can be read back", () => {
        const saved = exercisePackageSchema.parse(sample);
        expect(exercisePackageSchema.parse(JSON.parse(JSON.stringify(saved)))).toEqual(saved);
    });

    test("drops fields the laptop has no business holding", () => {
        const parsed = exercisePackageSchema.parse({
            ...sample,
            exercise: { ...exercise, submissionToken: "secret" },
            questions: [{ ...question, submitterPhone: "+2348000000000" }],
        });

        expect(parsed.exercise).not.toHaveProperty("submissionToken");
        expect(parsed.questions[0]).not.toHaveProperty("submitterPhone");
    });

    test("applies the question rules", () => {
        expect(accepts({ questions: [{ ...question, correctIndex: 2 }] })).toBe(false);
        expect(accepts({ questions: [{ ...question, prompt: "" }] })).toBe(false);
    });

    test("needs at least one question, each with its own id", () => {
        expect(accepts({ questions: [] })).toBe(false);
        expect(accepts({ questions: [question, question] })).toBe(false);
        expect(accepts({ questions: [{ ...question, id: undefined }] })).toBe(false);
    });

    test("checks the exercise details", () => {
        expect(accepts({ exercise: { ...exercise, title: " " } })).toBe(false);
        expect(accepts({ exercise: { ...exercise, date: "06/12/2026" } })).toBe(false);
        expect(accepts({ exercise: { ...exercise, groupMin: 0 } })).toBe(false);
        expect(accepts({ exercise: { ...exercise, groupMin: 5, groupMax: 4 } })).toBe(false);
    });

    test.each(["packageVersion", "exercise", "questions", "branding"])("needs %s", (key) => {
        expect(accepts({ [key]: undefined })).toBe(false);
    });
});
