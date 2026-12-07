import { describe, expect, test } from "bun:test";
import { buildPackage, type ExerciseRow, type Sign } from "../exercise-package";

const question = (n: number, changes: Partial<ExerciseRow["question"][number]> = {}) => ({
    id: `00000000-0000-0000-0000-00000000000${n}`,
    type: "multiple_choice",
    category: "general",
    prompt: `Question ${n}`,
    options: ["One", "Two"],
    correct_index: 1,
    time_limit_s: null,
    bible_ref: null,
    image_path: null,
    position: n,
    created_at: `2026-12-0${n}T00:00:00Z`,
    // Not part of a package, and must not slip into one.
    submitter_name: "A Teacher",
    ...changes,
});

const row = (questions: ExerciseRow["question"]) => ({
    id: "11111111-1111-1111-1111-111111111111",
    title: "Faith",
    exercise_date: "2026-12-13",
    lesson_no: 14,
    lesson_topic: null,
    bible_passage: "James 2",
    memory_verse: null,
    group_min: 2,
    group_max: 6,
    package_version: 7,
    submission_token: "secret-token",
    question: questions,
});

const sign: Sign = async (path) => `https://files.example.com/question-images/${path}`;

describe("the exercise package", () => {
    test("holds the questions in playing order, and nothing about submitters", async () => {
        const built = await buildPackage(
            row([
                question(3, { position: null }),
                question(2),
                question(4, { position: null }),
                question(1),
            ]),
            null,
            sign,
        );

        expect(built.packageVersion).toBe(7);
        expect(built.questions.map((q) => q.prompt)).toEqual([
            "Question 1",
            "Question 2",
            "Question 3",
            "Question 4",
        ]);
        expect(JSON.stringify(built)).not.toMatch(/Teacher|secret-token/);
        expect(built.branding).toEqual({ churchName: null });
    });

    test("links pictures and carries the church name", async () => {
        const built = await buildPackage(
            row([question(1, { image_path: "a.png" })]),
            { church_name: "Sample Parish" },
            sign,
        );
        expect(built.questions[0]?.imageUrl).toBe(
            "https://files.example.com/question-images/a.png",
        );
        expect(built.branding).toEqual({ churchName: "Sample Parish" });
    });

    test("fails without a question's picture", async () => {
        const none: Sign = async () => null;
        expect(
            buildPackage(row([question(1, { image_path: "a.png" })]), null, none),
        ).rejects.toThrow();
    });

    test("refuses stored data the game couldn't play", async () => {
        expect(buildPackage(row([]), null, sign)).rejects.toThrow();
        expect(
            buildPackage(row([question(1, { correct_index: 9 })]), null, sign),
        ).rejects.toThrow();
    });
});
