import { describe, expect, test } from "bun:test";
import { formatScore, groupScore, percentage, roundForDisplay, totalScore } from "../scoring";

describe("scoring", () => {
    test("group score is correct ÷ eligible", () => {
        expect(groupScore(9, 10)).toBe(0.9);
        expect(groupScore(0, 4)).toBe(0);
    });

    test("a group with no eligible members has an empty score that adds 0", () => {
        expect(groupScore(0, 0)).toBeNull();
        expect(formatScore(null)).toBe("—");
        expect(totalScore([1, null, 0.5])).toBe(1.5);
    });

    test.each([
        [7 / 9, "0.78"],
        [8.665, "8.67"],
        [1.005, "1.01"],
        [0.1 + 0.2, "0.30"],
        [10, "10.00"],
    ])("displays %p as %s", (value, shown) => {
        expect(formatScore(value)).toBe(shown);
    });

    test("totals are summed before rounding", () => {
        // Rounding each third first would give 0.99.
        expect(roundForDisplay(totalScore([1 / 3, 1 / 3, 1 / 3]))).toBe(1);
    });

    test("percentage", () => {
        expect(percentage(2, 3)).toBe(66.67);
        expect(percentage(0, 0)).toBeNull();
    });
});
