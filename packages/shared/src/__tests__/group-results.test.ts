import { describe, expect, test } from "bun:test";
import { type FinishedRun, groupResults } from "../group-results";

/** `groups[i]` lists, for each eligible member of group i, whether they were right. */
function run(groups: (boolean | null)[][], changes: Partial<FinishedRun> = {}): FinishedRun {
    const eligible: Record<string, number> = {};
    const answers: Record<string, { option: number }> = {};
    groups.forEach((members, groupIndex) => {
        members.forEach((right, n) => {
            const id = `${groupIndex}-${n}`;
            eligible[id] = groupIndex;
            // null: did not answer.
            if (right !== null) answers[id] = { option: right ? 1 : 0 };
        });
    });
    return {
        type: "multiple_choice",
        correctIndex: 1,
        skipped: false,
        eligible,
        answers,
        ...changes,
    };
}

describe("groupResults", () => {
    test("scores correct ÷ eligible, counting no answer as wrong", () => {
        const results = groupResults(2, [run([[true, false, null, true], [true]])]);

        expect(results).toEqual([
            { groupIndex: 1, perQuestion: [1], total: 1, position: 1 },
            { groupIndex: 0, perQuestion: [0.5], total: 0.5, position: 2 },
        ]);
    });

    test("a group with nobody eligible has an empty score that adds 0", () => {
        const [first, second] = groupResults(2, [run([[true], []])]);

        expect(first).toMatchObject({ groupIndex: 0, total: 1 });
        expect(second).toEqual({ groupIndex: 1, perQuestion: [null], total: 0, position: 2 });
    });

    test.each([
        ["a poll", { type: "poll", correctIndex: null }],
        ["a skipped question", { skipped: true }],
    ] as const)("%s is not scored", (_name, changes) => {
        const results = groupResults(1, [run([[true]], changes)]);
        expect(results[0]).toMatchObject({ perQuestion: [null], total: 0 });
    });

    test("adds up the questions", () => {
        const results = groupResults(1, [run([[true, false]]), run([[true, true]])]);
        expect(results[0]).toMatchObject({ perQuestion: [0.5, 1], total: 1.5 });
    });

    test("ties share a place and no number is skipped", () => {
        const results = groupResults(4, [run([[false], [true], [true], [false, false]])]);

        expect(results.map((r) => [r.groupIndex, r.position])).toEqual([
            [1, 1],
            [2, 1],
            [0, 2],
            [3, 2],
        ]);
    });

    test("totals that look the same on screen share a place", () => {
        // Three thirds against one whole: 0.999… and 1.
        const third = run([[true, false, false], [false]]);
        const results = groupResults(2, [third, third, third, run([[false], [true]])]);

        expect(results.map((r) => r.position)).toEqual([1, 1]);
    });

    test("before any question, every group is first with 0", () => {
        expect(groupResults(3, []).map((r) => [r.total, r.position])).toEqual([
            [0, 1],
            [0, 1],
            [0, 1],
        ]);
    });
});
