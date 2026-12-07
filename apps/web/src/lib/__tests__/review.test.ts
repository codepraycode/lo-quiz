import { describe, expect, test } from "bun:test";
import { canMoveQuestion, EXERCISE_FROM, type QuestionStatus } from "../review";

const ALL: QuestionStatus[] = ["pending", "approved", "rejected"];

describe("review", () => {
    test("a question moves only as the lifecycle allows", () => {
        const allowed = ALL.flatMap((from) =>
            ALL.filter((to) => canMoveQuestion(from, to)).map((to) => `${from}>${to}`),
        );
        expect(allowed).toEqual([
            "pending>approved",
            "pending>rejected",
            "approved>pending",
            "rejected>pending",
        ]);
    });

    test("a played or archived exercise can't be made ready or reopened", () => {
        const from: string[] = Object.values(EXERCISE_FROM).flat();
        expect(from).not.toContain("played");
        expect(from).not.toContain("archived");
    });
});
