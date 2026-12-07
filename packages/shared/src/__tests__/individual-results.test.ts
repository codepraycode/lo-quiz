import { describe, expect, test } from "bun:test";
import type { FinishedRun } from "../group-results";
import { individualResults } from "../individual-results";

const people = (...ids: string[]) => ids.map((id) => ({ id, removed: false }));

/** A scored question whose right answer is option 0. */
function run(eligible: string[], right: string[], extra: Partial<FinishedRun> = {}): FinishedRun {
    return {
        type: "multiple_choice",
        correctIndex: 0,
        skipped: false,
        eligible: Object.fromEntries(eligible.map((id) => [id, 0])),
        answers: Object.fromEntries(
            eligible.map((id) => [id, { option: right.includes(id) ? 0 : 1 }]),
        ),
        ...extra,
    };
}

const table = (results: ReturnType<typeof individualResults>["results"]) =>
    results.map((r) => [r.participant.id, r.correct, r.eligible, r.percentage, r.position]);

describe("individual results", () => {
    test("rank by percentage, sharing places without gaps", () => {
        const all = ["a", "b", "c", "d"];
        const { results, best, classAverage } = individualResults(people(...all), [
            run(all, ["a", "b", "c"]),
            run(all, ["a", "b"]),
            run(all, ["d"]),
        ]);

        expect(table(results)).toEqual([
            ["a", 2, 3, 66.67, 1],
            ["b", 2, 3, 66.67, 1],
            ["c", 1, 3, 33.33, 2],
            ["d", 1, 3, 33.33, 2],
        ]);
        expect(best.map((r) => r.participant.id)).toEqual(["a", "b"]);
        expect(classAverage).toBe(50);
    });

    test("don't penalise a late joiner for questions asked before they came", () => {
        const { results } = individualResults(people("early", "late"), [
            run(["early"], []),
            run(["early", "late"], ["early", "late"]),
        ]);

        expect(table(results)).toEqual([
            ["late", 1, 1, 100, 1],
            ["early", 1, 2, 50, 2],
        ]);
    });

    test("count no answer as wrong, and skip polls and skipped questions", () => {
        const { results } = individualResults(people("a"), [
            run(["a"], ["a"]),
            run(["a"], [], { answers: {} }),
            run(["a"], ["a"], { type: "poll", correctIndex: null }),
            run(["a"], ["a"], { skipped: true }),
        ]);

        expect(table(results)).toEqual([["a", 1, 2, 50, 1]]);
    });

    test("leave someone with nothing to answer unranked and out of the average", () => {
        const { results, classAverage } = individualResults(people("none", "a"), [
            run(["a"], ["a"]),
        ]);

        expect(table(results)).toEqual([
            ["a", 1, 1, 100, 1],
            ["none", 0, 0, null, null],
        ]);
        expect(classAverage).toBe(100);
    });

    test("leave removed participants out altogether", () => {
        const { results, best, classAverage } = individualResults(
            [
                { id: "gone", removed: true },
                { id: "a", removed: false },
            ],
            [run(["gone", "a"], ["gone"])],
        );

        expect(table(results)).toEqual([["a", 0, 1, 0, 1]]);
        expect(best).toHaveLength(1);
        expect(classAverage).toBe(0);
    });

    test("have no best student or average when no one has a percentage", () => {
        const empty = individualResults(people("a"), []);
        expect(empty.best).toEqual([]);
        expect(empty.classAverage).toBeNull();
    });
});
