import { describe, expect, test } from "bun:test";
import { ACTIVATION_ALPHABET, normaliseActivationCode } from "../activation";

describe("activation code", () => {
    test("has no look-alike characters", () => {
        for (const character of "0O1IL") expect(ACTIVATION_ALPHABET).not.toContain(character);
        expect(new Set(ACTIVATION_ALPHABET).size).toBe(ACTIVATION_ALPHABET.length);
    });

    test("accepts it however it is typed", () => {
        for (const typed of ["ABCD2345", "abcd2345", " abcd-2345 ", "ABCD 2345"]) {
            expect(normaliseActivationCode(typed)).toBe("ABCD2345");
        }
    });

    test("refuses what can't be a code", () => {
        for (const typed of ["", "ABCD234", "ABCD23456", "ABCD234O", "ABCD234!"]) {
            expect(normaliseActivationCode(typed)).toBeNull();
        }
    });
});
