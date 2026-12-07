import { describe, expect, test } from "bun:test";
import { isImagePathFor, newImagePath } from "../question-image";

const EXERCISE = "00000000-0000-0000-0000-000000000001";
const OTHER = "00000000-0000-0000-0000-000000000002";

describe("question picture paths", () => {
    test("a new path belongs to its exercise, and is new each time", () => {
        const path = newImagePath(EXERCISE);
        expect(isImagePathFor(EXERCISE, path)).toBe(true);
        expect(newImagePath(EXERCISE)).not.toBe(path);
    });

    test("anything else from a browser is refused", () => {
        for (const path of [
            newImagePath(OTHER),
            `${EXERCISE}/picture.jpg`,
            `${EXERCISE}/${OTHER}.svg`,
            `${EXERCISE}/../${newImagePath(OTHER)}`,
            "",
        ]) {
            expect(isImagePathFor(EXERCISE, path)).toBe(false);
        }
    });
});
