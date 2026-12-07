import { describe, expect, test } from "bun:test";
import { EXERCISE_LIMITS, exerciseDetailsSchema } from "../exercise";

const form = {
    title: "  Faith and works  ",
    date: "2026-12-13",
    lessonNo: "14",
    lessonTopic: "Faith",
    biblePassage: "James 2:14-26",
    memoryVerse: "",
    groupMin: "2",
    groupMax: "20",
};

const badFields = (changes: Partial<typeof form>) =>
    exerciseDetailsSchema
        .safeParse({ ...form, ...changes })
        .error?.issues.map((issue) => issue.path[0]) ?? [];

describe("exercise details", () => {
    test("turns form text into the stored values", () => {
        expect(exerciseDetailsSchema.parse(form)).toEqual({
            title: "Faith and works",
            date: "2026-12-13",
            lessonNo: 14,
            lessonTopic: "Faith",
            biblePassage: "James 2:14-26",
            memoryVerse: null,
            groupMin: 2,
            groupMax: 20,
        });
    });

    test("only the title, date and group limits are required", () => {
        const bare = {
            ...form,
            lessonNo: " ",
            lessonTopic: " ",
            biblePassage: "",
        };
        expect(exerciseDetailsSchema.parse(bare)).toMatchObject({
            lessonNo: null,
            lessonTopic: null,
            biblePassage: null,
        });
        expect(badFields({ title: "  " })).toEqual(["title"]);
        expect(badFields({ date: "" })).toEqual(["date"]);
        expect(badFields({ groupMin: "" })).toEqual(["groupMin"]);
        expect(badFields({ groupMax: "" })).toEqual(["groupMax"]);
    });

    test("refuses a date that doesn't exist", () => {
        expect(badFields({ date: "2026-02-30" })).toEqual(["date"]);
        expect(badFields({ date: "13/12/2026" })).toEqual(["date"]);
    });

    test("numbers are whole and in range", () => {
        for (const value of ["0", "-1", "2.5", "1e3", "two", "1000"]) {
            expect(badFields({ lessonNo: value })).toEqual(["lessonNo"]);
        }
        expect(badFields({ groupMin: "0" })).toEqual(["groupMin"]);
        expect(badFields({ groupMax: String(EXERCISE_LIMITS.maxGroups + 1) })).toEqual([
            "groupMax",
        ]);
    });

    test("says what a number should be", () => {
        const result = exerciseDetailsSchema.safeParse({ ...form, lessonNo: "abc" });
        expect(result.error?.issues[0]?.message).toBe("A whole number from 1 to 999");
    });

    test("the most groups can't be below the fewest", () => {
        expect(badFields({ groupMin: "6", groupMax: "5" })).toEqual(["groupMax"]);
        expect(badFields({ groupMin: "5", groupMax: "5" })).toEqual([]);
    });

    test("a bad group number is the only thing blamed", () => {
        expect(badFields({ groupMin: "abc" })).toEqual(["groupMin"]);
        // A mistake elsewhere doesn't hide the groups being the wrong way round.
        expect(badFields({ title: "", groupMin: "6", groupMax: "5" })).toEqual([
            "title",
            "groupMax",
        ]);
    });

    test("counts characters as people do", () => {
        // "ọ" typed as two code points is one character after NFC.
        const title = "ọ".repeat(EXERCISE_LIMITS.titleLength);
        expect(badFields({ title })).toEqual([]);
        expect(badFields({ title: `${title}a` })).toEqual(["title"]);
    });
});
