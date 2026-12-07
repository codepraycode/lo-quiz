import { describe, expect, test } from "bun:test";
import { standingsView } from "../standings-view";

const row = (groupIndex: number, name: string, total: number, position: number) => ({
    groupIndex,
    name,
    total,
    position,
});

describe("standingsView", () => {
    test("each group's bar is its share of the top total", () => {
        const { rows } = standingsView([row(0, "A", 4, 1), row(1, "B", 2, 2), row(2, "C", 0, 3)]);

        expect(rows.map((r) => r.share)).toEqual([1, 0.5, 0]);
    });

    test("no bars grow while everyone is on zero", () => {
        const { rows } = standingsView([row(0, "A", 0, 1), row(1, "B", 0, 1)]);

        expect(rows.map((r) => r.share)).toEqual([0, 0]);
    });

    test("says who leads and by how much", () => {
        const { lead } = standingsView([row(0, "A", 3.5, 1), row(1, "B", 3, 2)]);

        expect(lead).toEqual({ names: ["A"], gap: 0.5 });
    });

    test("a tie at the top has no gap", () => {
        const { lead } = standingsView([row(0, "A", 3, 1), row(1, "B", 3, 1), row(2, "C", 1, 2)]);

        expect(lead).toEqual({ names: ["A", "B"], gap: null });
    });

    test("works out who moved from the last question's scores", () => {
        // Before the question: A 2, B 1, C 0. After: A 2, B 1, C 2 (it scored 2).
        const { rows, climber } = standingsView(
            [row(2, "C", 2, 1), row(0, "A", 2, 1), row(1, "B", 1, 2)],
            [0, 0, 2],
        );

        expect(rows.find((r) => r.name === "C")?.moved).toBe(2);
        expect(rows.find((r) => r.name === "A")?.moved).toBe(0);
        expect(rows.find((r) => r.name === "B")?.moved).toBe(0);
        expect(climber).toEqual({ name: "C", places: 2 });
    });

    test("shows what each group gained, and a dash for a group with no one eligible", () => {
        const { rows } = standingsView([row(0, "A", 1, 1), row(1, "B", 0, 2)], [1, null]);

        expect(rows.map((r) => r.gained)).toEqual([1, null]);
    });

    test("nobody has moved after the first question, when everyone was level", () => {
        const { rows, climber } = standingsView(
            [row(0, "A", 1, 1), row(1, "B", 0, 2), row(2, "C", 0, 2)],
            [1, 0, 0],
        );

        expect(rows.map((r) => r.moved)).toEqual([null, null, null]);
        expect(climber).toBeNull();
    });

    test("with no scores there is no movement and no gain", () => {
        const { rows } = standingsView([row(0, "A", 1, 1)]);

        expect(rows[0]?.moved).toBeNull();
        expect(rows[0]?.gained).toBeUndefined();
    });
});
