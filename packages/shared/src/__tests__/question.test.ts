import { describe, expect, test } from "bun:test";
import { QUESTION_TYPE_RULES, questionSchema, questionTimeLimitS } from "../question";

const base = {
    type: "multiple_choice",
    category: "teaching",
    prompt: "Who built the ark?",
    options: ["Noah", "Moses"],
    correctIndex: 0,
};

const accepts = (changes: object) => questionSchema.safeParse({ ...base, ...changes }).success;

describe("question types", () => {
    test("default times and scoring match the spec", () => {
        expect(QUESTION_TYPE_RULES).toEqual({
            multiple_choice: { scored: true, defaultTimeS: 20 },
            true_false: { scored: true, defaultTimeS: 15 },
            complete_verse: { scored: true, defaultTimeS: 25 },
            poll: { scored: false, defaultTimeS: 20 },
        });
    });

    test("a question's own time wins over the default", () => {
        expect(questionTimeLimitS("complete_verse", null)).toBe(25);
        expect(questionTimeLimitS("complete_verse", 40)).toBe(40);
    });
});

describe("questionSchema", () => {
    test("fills in what was left empty", () => {
        expect(questionSchema.parse(base)).toMatchObject({ timeLimitS: null, bibleRef: null });
        expect(questionSchema.parse({ ...base, bibleRef: "  " }).bibleRef).toBeNull();
    });

    test("trims text", () => {
        const parsed = questionSchema.parse({ ...base, prompt: " Who? ", options: [" A ", "B"] });
        expect(parsed.prompt).toBe("Who?");
        expect(parsed.options).toEqual(["A", "B"]);
    });

    test.each(["multiple_choice", "complete_verse", "poll"])("%s takes 2–4 options", (type) => {
        const correct = type === "poll" ? null : 0;
        const count = (n: number) =>
            accepts({ type, correctIndex: correct, options: Array(n).fill("x") });

        expect([1, 2, 3, 4, 5].map(count)).toEqual([false, true, true, true, false]);
    });

    test("true/false options are fixed", () => {
        const type = "true_false";
        expect(accepts({ type, options: ["True", "False"] })).toBe(true);
        expect(accepts({ type, options: ["False", "True"] })).toBe(false);
        expect(accepts({ type, options: ["Yes", "No"] })).toBe(false);
        expect(accepts({ type, options: ["True", "False", "Maybe"] })).toBe(false);
    });

    test.each(["multiple_choice", "complete_verse", "true_false"])(
        "%s needs one correct option that exists",
        (type) => {
            const options = ["True", "False"];
            expect(accepts({ type, options, correctIndex: 1 })).toBe(true);
            for (const correctIndex of [null, undefined, -1, 2, 0.5]) {
                expect(accepts({ type, options, correctIndex })).toBe(false);
            }
        },
    );

    test("a poll has no correct answer", () => {
        expect(accepts({ type: "poll", correctIndex: undefined })).toBe(true);
        expect(accepts({ type: "poll", correctIndex: 0 })).toBe(false);
    });

    test.each([
        ["prompt", 160],
        ["bibleRef", 40],
    ])("%s allows at most %i characters", (field, max) => {
        expect(accepts({ [field]: "a".repeat(max) })).toBe(true);
        expect(accepts({ [field]: "a".repeat(max + 1) })).toBe(false);
    });

    test("an option allows at most 75 characters", () => {
        expect(accepts({ options: ["a".repeat(75), "b"] })).toBe(true);
        expect(accepts({ options: ["a".repeat(76), "b"] })).toBe(false);
    });

    test("counts characters, not UTF-16 units or separate tone marks", () => {
        expect(accepts({ prompt: "🙏".repeat(160) })).toBe(true);
        // "e" followed by a combining accent is one character once joined.
        expect(accepts({ prompt: "é".repeat(160) })).toBe(true);
    });

    test("the prompt and options cannot be blank", () => {
        expect(accepts({ prompt: "   " })).toBe(false);
        expect(accepts({ options: ["Noah", " "] })).toBe(false);
    });

    test("time is 5–120 whole seconds, or empty", () => {
        for (const timeLimitS of [null, 5, 120]) expect(accepts({ timeLimitS })).toBe(true);
        for (const timeLimitS of [0, 4, 121, 7.5]) expect(accepts({ timeLimitS })).toBe(false);
    });

    test("rejects unknown types and categories", () => {
        expect(accepts({ type: "essay" })).toBe(false);
        expect(accepts({ category: "sport" })).toBe(false);
    });
});
