import { describe, expect, test } from "bun:test";
import { TEACHER_ENTRY, teacherProblem } from "../teacher-entry";

describe("what a teacher confirms", () => {
    test("goes ahead with a name, a number, being 18 or older and agreeing", () => {
        expect(teacherProblem("Ada Obi", "0803 123 4567", true, true)).toBeNull();
    });

    test("is held until they say they are 18 or older", () => {
        expect(teacherProblem("Ada Obi", "08031234567", false, true)).toBe(TEACHER_ENTRY.adult);
    });

    test("is held until they agree to the terms and privacy policy", () => {
        expect(teacherProblem("Ada Obi", "08031234567", true, false)).toBe(TEACHER_ENTRY.agree);
    });

    test("asks for the name and number before the ticks", () => {
        expect(teacherProblem("", "08031234567", false, false)).toBe(TEACHER_ENTRY.name);
        expect(teacherProblem("Ada Obi", "123", false, false)).toBe(TEACHER_ENTRY.phone);
    });
});
