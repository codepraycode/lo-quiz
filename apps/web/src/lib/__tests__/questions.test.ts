import { describe, expect, test } from "bun:test";
import {
    checkQuestion,
    newQuestion,
    previewSeconds,
    type QuestionValues,
    toQuestionRow,
    toQuestionValues,
} from "../questions";

const typed: QuestionValues = {
    ...newQuestion(),
    prompt: "Who succeeded Moses?",
    options: [{ text: "Aaron" }, { text: "Joshua" }],
    correct: 1,
};

const rowOf = (values: QuestionValues) => {
    const { question } = checkQuestion(values);
    if (!question) throw new Error("expected a valid question");
    return toQuestionRow(question);
};

describe("the question form", () => {
    test("a saved question comes back into the form unchanged", () => {
        const full = { ...typed, timeLimitS: "30", bibleRef: "Joshua 1:1" };
        expect(toQuestionValues(rowOf(full))).toEqual(full);
    });

    test("true or false always stores True and False, whatever was typed before", () => {
        const row = rowOf({ ...typed, type: "true_false", correct: 0 });
        expect(row.options).toEqual(["True", "False"]);
        expect(toQuestionValues(row).options).toHaveLength(4);
    });

    test("a poll stores no correct answer, even if one was chosen before", () => {
        expect(rowOf({ ...typed, type: "poll" }).correct_index).toBeNull();
    });

    test("says what is wrong, beside each field", () => {
        const { errors } = checkQuestion({
            ...typed,
            prompt: " ",
            options: [{ text: "Aaron" }, { text: "" }],
            correct: null,
            timeLimitS: "soon",
        });
        expect(errors).toEqual({
            prompt: "Write the question",
            options: [undefined, "Write this option, or remove it"],
            correct: "Choose the correct answer",
            timeLimitS: "A whole number from 5 to 120, or leave it empty",
        });
    });

    test("refuses a correct answer that isn't one of the options", () => {
        expect(checkQuestion({ ...typed, correct: 2 }).errors?.correct).toBeDefined();
    });

    test("the preview counts down the typed time, or the type's default", () => {
        expect(previewSeconds("true_false", "")).toBe(15);
        expect(previewSeconds("true_false", "40")).toBe(40);
        expect(previewSeconds("poll", "abc")).toBe(20);
    });
});
