import { describe, expect, test } from "bun:test";
import type { ResultsRecord } from "@lo-quiz/shared";
import { gameReport, REPORTS, reportCsv, reportFileName } from "../report";

const id = (n: number) => `00000000-0000-0000-0000-00000000000${n}`;
const person = (n: number, fullName: string, group: number | null, removed = false) => ({
    id: id(n),
    fullName,
    phone: `+234803000000${n}`,
    group,
    removed,
});
const ask = (
    index: number,
    type: string,
    category: string,
    prompt: string,
    eligible: number[],
    skipped = false,
) => ({
    index,
    question: {
        type,
        category,
        prompt,
        correctIndex: type === "poll" ? null : 0,
        options: ["Yes", "No"],
    },
    skipped,
    eligible: Object.fromEntries(eligible.map((n) => [id(n), n <= 2 || n === 6 ? 0 : 1])),
});
const answer = (n: number, questionIndex: number, option: number) => ({
    participantId: id(n),
    questionIndex,
    option,
});

// Faith: Ada, Bola, Femi. Hope: Chidi, Dayo, and Eze who was removed.
const record = {
    sessionId: id(9),
    startedAt: Date.parse("2026-12-13T09:30:00Z"),
    groups: [
        { id: 0, name: "Faith" },
        { id: 1, name: "Hope" },
    ],
    participants: [
        person(1, "Ada Obi", 0),
        person(2, "Bola Eze", 0),
        person(3, "Chidi Okoro", 1),
        person(4, "Dayo Bello", 1),
        person(5, "Eze Gone", 1, true),
        person(6, "Femi Silent", 0),
    ],
    questions: [
        ask(0, "true_false", "teaching", "Faith without works", [1, 2, 3, 4, 5, 6]),
        ask(1, "poll", "general", "A poll", [1, 2, 3, 4]),
        ask(2, "true_false", "teaching", "Skipped one", [1, 2, 3, 4, 5, 6], true),
        ask(3, "multiple_choice", "memory_verse", "Memory verse", [1, 2, 3, 4, 6]),
    ],
    answers: [
        answer(1, 0, 0),
        answer(2, 0, 1),
        answer(3, 0, 0),
        answer(4, 0, 0),
        answer(5, 0, 0),
        answer(1, 1, 0),
        answer(2, 1, 1),
        answer(1, 3, 1),
        answer(2, 3, 1),
        answer(3, 3, 1),
        answer(4, 3, 0),
    ],
    groupResults: [
        { groupIndex: 1, perQuestion: [1, null, null, 0.5], total: 1.5, position: 1 },
        { groupIndex: 0, perQuestion: [2 / 3, null, null, 0], total: 2 / 3, position: 2 },
    ],
} as unknown as ResultsRecord; // Only what the reports read.

const exercise = { title: "Ìgbàgbọ́: Faith & Works!", exercise_date: "2026-12-13" };
const report = gameReport(record, exercise, "Test Parish");

describe("the participation report", () => {
    test("counts those who answered a scored question, without the removed", () => {
        expect(report.participation.total).toEqual({
            name: "Everyone",
            registered: 5,
            answered: 4,
            percentage: 80,
        });
        expect(report.participation.groups).toEqual([
            { name: "Faith", registered: 3, answered: 2, percentage: 66.67 },
            { name: "Hope", registered: 2, answered: 2, percentage: 100 },
        ]);
    });

    test("an answer to a poll alone doesn't count as taking part", () => {
        const onlyPoll = {
            ...record,
            answers: [answer(1, 1, 0)],
        } as unknown as ResultsRecord;
        expect(gameReport(onlyPoll, exercise, null).participation.total.answered).toBe(0);
    });

    test("says how many of those eligible answered each question that was asked", () => {
        expect(report.participation.questions).toEqual([
            { number: 1, prompt: "Faith without works", eligible: 5, answered: 4, percentage: 80 },
            { number: 2, prompt: "A poll", eligible: 4, answered: 2, percentage: 50 },
            { number: 4, prompt: "Memory verse", eligible: 5, answered: 4, percentage: 80 },
        ]);
    });

    test("lists someone with no group on their own line", () => {
        const loose = {
            ...record,
            participants: [...record.participants, person(7, "Late Joiner", null)],
        } as ResultsRecord;
        expect(gameReport(loose, exercise, null).participation.groups.at(-1)).toMatchObject({
            name: "No group",
            registered: 1,
            answered: 0,
        });
    });
});

describe("the group results report", () => {
    test("shows each group's score for each scored question, best group first", () => {
        expect(report.groups.columns).toEqual([1, 4]);
        expect(report.groups.rows).toEqual([
            { position: 1, name: "Hope", members: 2, scores: ["1.00", "0.50"], total: "1.50" },
            { position: 2, name: "Faith", members: 3, scores: ["0.67", "0.00"], total: "0.67" },
        ]);
    });
});

describe("the most-missed report", () => {
    test("puts the most-missed question first, and leaves out polls and skipped ones", () => {
        expect(
            report.mostMissed.map((q) => [q.number, q.missed, q.eligible, q.percentage]),
        ).toEqual([
            [4, 4, 5, 80],
            [1, 2, 5, 40],
        ]);
        expect(report.mostMissed[0]?.category).toBe("Memory verse");
    });

    test("is empty when no one missed anything", () => {
        const perfect = {
            ...record,
            answers: record.answers.map((a) => ({ ...a, option: 0 })),
            participants: record.participants.filter((p) => p.id !== id(6)),
        } as ResultsRecord;
        // Femi is no longer eligible, so every question is answered and right by all who counted.
        const questions = perfect.questions.map((q) => ({
            ...q,
            eligible: Object.fromEntries(Object.entries(q.eligible).filter(([k]) => k !== id(6))),
        }));
        expect(gameReport({ ...perfect, questions }, exercise, null).mostMissed).toEqual([]);
    });

    test("keeps questions that tie in the order they were asked", () => {
        const tie = {
            ...record,
            questions: [
                ask(0, "true_false", "teaching", "First", [1]),
                ask(1, "true_false", "teaching", "Second", [1]),
            ],
            answers: [answer(1, 0, 1), answer(1, 1, 1)],
        } as unknown as ResultsRecord;
        expect(gameReport(tie, exercise, null).mostMissed.map((q) => q.number)).toEqual([1, 2]);
    });
});

describe("the categories report", () => {
    test("is the share of right answers among those eligible, for scored questions", () => {
        expect(report.categories).toEqual([
            { name: "Memory verse", questions: 1, correct: 1, eligible: 5, percentage: 20 },
            { name: "Teaching", questions: 1, correct: 3, eligible: 5, percentage: 60 },
        ]);
    });
});

describe("a game nobody joined", () => {
    const empty = gameReport(
        { ...record, participants: [], questions: [], answers: [], groupResults: [] },
        exercise,
        null,
    );

    test("has nothing to divide, and shows no percentages", () => {
        expect(empty.participation.total.percentage).toBeNull();
        expect(empty.mostMissed).toEqual([]);
        expect(empty.categories).toEqual([]);
        expect(reportCsv(empty, "participation")).toContain("Everyone,0,0,\r\n");
    });
});

describe("the reports as CSV", () => {
    test("each has a heading and its table", () => {
        const csv = reportCsv(report, "participation");
        expect(csv).toContain("Test Parish\r\n");
        expect(csv).toContain("Participation\r\n");
        expect(csv).toContain("Everyone,5,4,80\r\n");
        expect(csv).toContain("Faith,3,2,66.67\r\n");
        expect(reportCsv(report, "groups")).toContain("Position,Group,Members,Q1,Q4,Total\r\n");
        expect(reportCsv(report, "groups")).toContain("1,Hope,2,1.00,0.50,1.50\r\n");
        expect(reportCsv(report, "most-missed")).toContain(
            "4,Memory verse,Memory verse,5,4,80\r\n",
        );
        expect(reportCsv(report, "categories")).toContain("Teaching,1,3,5,60\r\n");
    });

    test("never holds a student's name or number", () => {
        for (const name of REPORTS) {
            const csv = reportCsv(report, name);
            expect(csv).not.toContain("Ada Obi");
            expect(csv).not.toContain("+234803");
        }
        expect(JSON.stringify(report)).not.toContain("Ada Obi");
        expect(JSON.stringify(report)).not.toContain(id(1));
    });

    test("names each file safely", () => {
        expect(reportFileName(exercise, "most-missed")).toBe(
            "lo-quiz-report-most-missed-igbagbo-faith-works-2026-12-13.csv",
        );
    });
});
