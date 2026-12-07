import { describe, expect, test } from "bun:test";
import { retryDelayMs } from "../retry-delay";

describe("upload retry delay", () => {
    test("grows from 5 s and stops at 5 min", () => {
        const seconds = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => retryDelayMs(n) / 1000);
        expect(seconds).toEqual([5, 10, 20, 40, 80, 160, 300, 300]);
    });

    test("stays sensible for any count", () => {
        expect(retryDelayMs(0)).toBe(5000);
        expect(retryDelayMs(10_000)).toBe(300_000);
    });
});
