import { describe, expect, test } from "bun:test";
import { autoAssignGroup } from "../groups";

describe("autoAssignGroup", () => {
    test.each([
        [[2, 1, 3], 1],
        [[3, 3, 2], 2],
        [[0, 0, 0], 0],
        [[2, 1, 1], 1],
        [[4], 0],
    ])("with %p members picks group %i", (counts, index) => {
        expect(autoAssignGroup(counts)).toBe(index);
    });

    test("fills groups in turn as people join", () => {
        const counts = [0, 0, 0];
        const order = Array.from({ length: 7 }, () => {
            const index = autoAssignGroup(counts);
            counts[index] = (counts[index] ?? 0) + 1;
            return index;
        });

        expect(order).toEqual([0, 1, 2, 0, 1, 2, 0]);
    });

    test("refuses an empty list of groups", () => {
        expect(() => autoAssignGroup([])).toThrow();
    });
});
