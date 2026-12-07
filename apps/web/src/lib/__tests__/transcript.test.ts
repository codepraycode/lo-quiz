import { describe, expect, test } from "bun:test";
import type { ResultsRecord } from "@lo-quiz/shared";
import { fileName, generalTranscript, individualTranscript, transcriptCsv } from "../transcript";

const id = (n: number) => `00000000-0000-0000-0000-00000000000${n}`;
const person = (n: number, fullName: string, removed = false) => ({
    id: id(n),
    fullName,
    phone: `+234803000000${n}`,
    group: 0,
    removed,
});

const record = {
    sessionId: id(9),
    startedAt: Date.parse("2026-12-13T09:30:00Z"),
    groups: [{ id: 0, name: "Faith" }],
    participants: [person(1, "Zainab Bello"), person(2, "Ada Obi"), person(3, "Gone Away", true)],
    questions: [
        {
            index: 0,
            question: { type: "true_false", correctIndex: 0, options: ["True", "False"] },
            skipped: false,
            eligible: { [id(1)]: 0, [id(2)]: 0, [id(3)]: 0 },
        },
    ],
    answers: [
        { participantId: id(1), questionIndex: 0, option: 0 },
        { participantId: id(2), questionIndex: 0, option: 0 },
    ],
    groupResults: [{ groupIndex: 0, perQuestion: [2 / 3], total: 2 / 3, position: 1 }],
} as unknown as ResultsRecord; // Only what the transcript reads.

const exercise = {
    title: "Ìgbàgbọ́: Faith & Works!",
    exercise_date: "2026-12-13",
    lesson_no: 14,
    lesson_topic: null,
    bible_passage: "James 2:14-26",
    memory_verse: null,
};

describe("the general transcript", () => {
    const transcript = generalTranscript(record, exercise, "Test Parish");

    test("lists participants by place then name, without anyone removed", () => {
        expect(transcript.participants.map((p) => [p.position, p.name, p.group])).toEqual([
            [1, "Ada Obi", "Faith"],
            [1, "Zainab Bello", "Faith"],
        ]);
        expect(transcript.best).toEqual(["Ada Obi", "Zainab Bello"]);
        expect(transcript.classAverage).toBe(100);
        expect(transcript.groups).toEqual([{ position: 1, name: "Faith", total: "0.67" }]);
    });

    test("heads it with what the exercise has, in Nigerian time", () => {
        expect(transcript.details.map(([label]) => label)).toEqual([
            "Date",
            "Lesson",
            "Bible passage",
            "Played",
        ]);
        expect(transcript.details.at(-1)?.[1]).toContain("10:30");
    });

    test("writes the same into a CSV", () => {
        const csv = transcriptCsv(transcript);
        expect(csv).toContain('1,Ada Obi,"=""+2348030000002""",Faith,1,1,100\r\n');
        expect(csv).toContain("Class average (%),100\r\n");
        expect(csv).toContain("1,Faith,0.67\r\n");
        expect(csv).not.toContain("Gone Away");
    });

    test("names the file safely", () => {
        expect(fileName(exercise, "pdf")).toBe(
            "lo-quiz-transcript-igbagbo-faith-works-2026-12-13.pdf",
        );
        expect(fileName({ ...exercise, title: "!!!" }, "csv")).toContain("-exercise-");
    });
});

describe("an individual transcript", () => {
    const question = (type: string, prompt: string) => ({
        type,
        prompt,
        correctIndex: type === "poll" ? null : 0,
        options: ["Yes", "No"],
    });
    const played = (index: number, type: string, prompt: string, eligible: number[]) => ({
        index,
        question: question(type, prompt),
        skipped: prompt === "Skipped",
        eligible: Object.fromEntries(eligible.map((n) => [id(n), 0])),
    });
    const game = {
        ...record,
        questions: [
            played(0, "multiple_choice", "Before she came", [1]),
            played(1, "multiple_choice", "Right one", [1, 2, 3]),
            played(2, "poll", "A poll", [1, 2]),
            played(3, "multiple_choice", "Skipped", [1, 2]),
            played(4, "multiple_choice", "Wrong one", [1, 2]),
            played(5, "multiple_choice", "Unanswered", [1, 2]),
        ],
        answers: [
            { participantId: id(2), questionIndex: 1, option: 0 },
            { participantId: id(2), questionIndex: 4, option: 1 },
        ],
    } as unknown as ResultsRecord;
    const of = (n: number) => individualTranscript(game, exercise, null, id(n));

    test("lists only the questions that count for them, with both answers", () => {
        expect(of(2)).toMatchObject({ name: "Ada Obi", correct: 1, eligible: 3 });
        expect(of(2)?.percentage).toBe(33.33);
        expect(
            of(2)?.questions.map((q) => [q.number, q.prompt, q.answer, q.correctAnswer, q.right]),
        ).toEqual([
            [2, "Right one", "A. Yes", "A. Yes", true],
            [5, "Wrong one", "B. No", "A. Yes", false],
            [6, "Unanswered", "No answer", "A. Yes", false],
        ]);
    });

    test("is not made for someone removed or unknown", () => {
        expect(of(3)).toBeNull();
        expect(of(7)).toBeNull();
    });

    test("names the file after them", () => {
        expect(fileName(exercise, "pdf", "Ọlá Adébáyọ̀")).toEndWith("2026-12-13-ola-adebayo.pdf");
    });
});
