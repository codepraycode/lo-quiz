import { describe, expect, test } from "bun:test";
import { denseRank } from "../ranking";

const positions = (values: (number | null)[]) =>
    denseRank(values, (value) => value).map(({ position }) => position);

describe("denseRank", () => {
    test("ties share a place and no number is skipped", () => {
        expect(positions([3, 5, 5, 4])).toEqual([1, 1, 2, 3]);
    });

    test("ties are decided on the displayed value", () => {
        expect(positions([0.784, 0.776])).toEqual([1, 1]);
    });

    test("empty values are unranked and last", () => {
        expect(positions([null, 0, 1])).toEqual([1, 2, null]);
    });
});
