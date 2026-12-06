import { describe, expect, test } from "bun:test";
import { fitScale } from "../components/fit-stage";

describe("fitScale", () => {
    test.each([
        [1920, 1080, 1],
        [3840, 2160, 2],
        [960, 540, 0.5],
        // Wider than 16:9: the height decides. Taller: the width does.
        [2560, 1080, 1],
        [1280, 1024, 1280 / 1920],
    ])("in a %i×%i window the scale is %d", (width, height, scale) => {
        expect(fitScale(width, height)).toBeCloseTo(scale);
    });
});
