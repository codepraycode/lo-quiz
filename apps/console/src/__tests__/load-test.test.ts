import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
    APPEAR_LIMIT_MS,
    describe as describeReport,
    judge,
    type LoadReport,
    percentile,
    type QuestionReport,
    runLoadTest,
    spread,
} from "../load-test";
import { createConsoleServer } from "../server";

describe("the numbers a load test reports", () => {
    test("finds the middle, the 95th percentile and the slowest", () => {
        const times = Array.from({ length: 100 }, (_, i) => i + 1);
        expect(spread(times)).toEqual({ count: 100, median: 50, p95: 95, slowest: 100 });
        expect(spread([30, 10, 20])).toEqual({ count: 3, median: 20, p95: 30, slowest: 30 });
    });

    test("copes with nothing and with one", () => {
        expect(spread([])).toEqual({ count: 0, median: 0, p95: 0, slowest: 0 });
        expect(percentile([7], 0.95)).toBe(7);
        expect(percentile([], 0.5)).toBe(0);
    });
});

const quiet: QuestionReport = {
    number: 1,
    appeared: spread([2, 3]),
    answered: spread([20, 30]),
    answersSent: 2,
    answersAccepted: 2,
    counted: 2,
    phonesTold: 2,
    phonesClosed: 2,
};
const game = (question: Partial<QuestionReport> = {}, report: Partial<LoadReport> = {}) =>
    ({
        phones: 2,
        registered: 2,
        registering: spread([10, 20]),
        questions: [{ ...quiet, ...question }],
        phonesAtTheEnd: 2,
        problems: [],
        ...report,
    }) satisfies LoadReport;

describe("judging a game against the targets", () => {
    test("passes a game where all went well", () => {
        expect(judge(game())).toEqual([]);
    });

    test("fails a question that reached a phone too long after the TV", () => {
        const slow = judge(game({ appeared: spread([2, APPEAR_LIMIT_MS + 1]) }));
        expect(slow).toEqual([
            "Question 1 reached a phone and the TV 501 ms apart. The target is 500 ms.",
        ]);
        expect(judge(game({ appeared: spread([APPEAR_LIMIT_MS]) }))).toEqual([]);
    });

    test("fails a question that didn't reach every phone", () => {
        expect(judge(game({ phonesTold: 1 }))).toEqual(["Question 1 reached only 1 of 2 phones."]);
    });

    test("fails answers that were refused", () => {
        expect(judge(game({ answersAccepted: 1, counted: 1 }))).toEqual([
            "Question 1: 1 answers were refused.",
        ]);
    });

    test("fails when the TV's count isn't the answers accepted", () => {
        expect(judge(game({ counted: 1 }))).toEqual([
            "Question 1: the TV counted 1, not 2 answers.",
        ]);
    });

    test("fails when a phone never saw the end", () => {
        expect(judge(game({}, { phonesAtTheEnd: 1 }))).toEqual(["Only 1 phones saw the game end."]);
    });

    test("is written for a host to read", () => {
        const lines = describeReport(game());
        expect(lines[0]).toBe("Joined: 2 of 2 phones (median 10 ms, slowest 20 ms)");
        expect(lines[1]).toContain(
            "Question 1: reached 2 phones, never more than 3 ms from the TV",
        );
        expect(lines.at(-1)).toBe("The end: 2 phones saw the podium");
    });
});

describe("a whole game with simulated phones", () => {
    let folder = "";
    let server: ReturnType<typeof createConsoleServer>;
    let url = "";

    beforeAll(async () => {
        folder = await mkdtemp(join(tmpdir(), "loquiz-load-"));
        const sample = Bun.file(join(import.meta.dir, "../../sample/sample-exercise.json"));
        await Bun.write(join(folder, "sample-exercise.json"), await sample.text());
        server = createConsoleServer({ exercisesDir: folder });
        await new Promise<void>((resolve) => server.http.listen(0, "127.0.0.1", resolve));
        url = `http://127.0.0.1:${(server.http.address() as AddressInfo).port}`;
    });
    afterAll(async () => {
        server.game.stop();
        await server.io.close();
        await rm(folder, { recursive: true, force: true });
    });

    test("joins, answers every question and ends, with nothing lost", async () => {
        const report = await runLoadTest({
            url,
            phones: 25,
            file: "sample-exercise.json",
            answerSpreadMs: 100,
            getReadyS: 0,
        });

        expect(report.problems).toEqual([]);
        expect(report.registered).toBe(25);
        expect(report.questions).toHaveLength(4);
        for (const question of report.questions) {
            expect(question.phonesTold).toBe(25);
            expect(question.answersAccepted).toBe(25);
            // What the TV counted is what the phones were told they sent.
            expect(question.counted).toBe(25);
        }
        expect(report.phonesAtTheEnd).toBe(25);
    }, 30_000);
});
