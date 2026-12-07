import { describe, expect, test } from "bun:test";
import { NEW_EXERCISE, readExerciseForm, showDate, toRow, toValues } from "../exercises";

function formOf(values: Record<string, string>) {
    const form = new FormData();
    for (const [name, value] of Object.entries(values)) form.set(name, value);
    return form;
}

const typed = { ...NEW_EXERCISE, title: "Lesson 14", date: "2026-12-13", lessonNo: "14" };

describe("the exercise form", () => {
    test("a saved exercise comes back into the form unchanged", () => {
        const { details } = readExerciseForm(formOf(typed));
        expect(details).not.toBeNull();
        if (details) expect(toValues(toRow(details))).toEqual(typed);
    });

    test("a refused form keeps what was typed and says what is wrong", () => {
        const input = { ...typed, title: "", groupMin: "9", groupMax: "3" };
        const result = readExerciseForm(formOf(input));
        expect(result.details).toBeNull();
        expect(result.values).toEqual(input);
        expect(Object.keys(result.errors ?? {})).toContain("title");
    });

    test("never writes status, submission link or package version", () => {
        const sneaky = formOf({ ...typed, status: "ready", package_version: "9" });
        const { details } = readExerciseForm(sneaky);
        expect(details && Object.keys(toRow(details))).toEqual([
            "title",
            "exercise_date",
            "lesson_no",
            "lesson_topic",
            "bible_passage",
            "memory_verse",
            "group_min",
            "group_max",
        ]);
    });

    test("missing fields are refused, not guessed", () => {
        expect(readExerciseForm(new FormData()).details).toBeNull();
    });

    test("shows a plain date without moving it by a time zone", () => {
        expect(showDate("2026-12-13")).toBe("13 Dec 2026");
        expect(showDate("2027-01-01")).toBe("1 Jan 2027");
    });
});
