import { describe, expect, test } from "bun:test";
import { questionSchema } from "../question";

const old = {
    type: "complete_verse",
    category: "memory_verse",
    prompt: "This book of the law shall not depart out of thy ___",
    options: ["mouth", "heart"],
    correctIndex: 0,
};

// Games played, and exercises downloaded, before the type was removed must still be readable.
describe("a saved complete_verse question", () => {
    test("is read as multiple choice, with the time it had", () => {
        const question = questionSchema.parse(old);
        expect(question.type).toBe("multiple_choice");
        expect(question.timeLimitS).toBe(25);
        expect(question.correctIndex).toBe(0);
    });

    test("keeps a time of its own", () => {
        expect(questionSchema.parse({ ...old, timeLimitS: 40 }).timeLimitS).toBe(40);
    });
});
