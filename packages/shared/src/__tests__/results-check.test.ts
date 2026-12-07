import { describe, expect, test } from "bun:test";
import type { ResultsRecord } from "../console-api";
import { resultsProblem } from "../results-check";
import { sessionSettingsSchema } from "../settings";

const id = (n: number) => `00000000-0000-0000-0000-00000000000${n}`;
const person = (n: number, group: number) => ({
    id: id(n),
    fullName: `Test Player${n}`,
    phone: `+23480300000${10 + n}`,
    group,
    removed: false,
});

// Group A has two people, one right: 0.5. Group B has one, right: 1.
const record: ResultsRecord = {
    sessionId: id(8),
    exerciseId: id(9),
    consoleVersion: "1.0.0",
    deviceId: id(7),
    startedAt: 1,
    endedAt: 2,
    settings: sessionSettingsSchema().parse({ groupCount: 2 }),
    questions: [
        {
            index: 0,
            question: {
                id: id(4),
                type: "true_false",
                category: "general",
                prompt: "Sky?",
                options: ["True", "False"],
                correctIndex: 0,
                timeLimitS: null,
                bibleRef: null,
            },
            skipped: false,
            eligible: { [id(1)]: 0, [id(2)]: 0, [id(3)]: 1 },
        },
    ],
    groups: [
        { id: 0, name: "Group A" },
        { id: 1, name: "Group B" },
    ],
    participants: [person(1, 0), person(2, 0), person(3, 1)],
    answers: [
        { participantId: id(1), questionIndex: 0, option: 0, receivedAt: 1 },
        { participantId: id(3), questionIndex: 0, option: 0, receivedAt: 1 },
    ],
    groupResults: [
        { groupIndex: 1, perQuestion: [1], total: 1, position: 1 },
        { groupIndex: 0, perQuestion: [0.5], total: 0.5, position: 2 },
    ],
};

// The list is never empty here.
const first = <T>(list: T[]) => list[0] as T;

const changed = (change: (copy: ResultsRecord) => void) => {
    const copy = structuredClone(record);
    change(copy);
    return resultsProblem(copy);
};

describe("the re-check of a results record", () => {
    test("accepts numbers that follow from the answers", () => {
        expect(resultsProblem(record)).toBeNull();
    });

    test.each<[string, (copy: ResultsRecord) => void]>([
        ["a raised total", (r) => Object.assign(r.groupResults[1] ?? {}, { total: 2 })],
        ["a swapped place", (r) => Object.assign(r.groupResults[1] ?? {}, { position: 1 })],
        [
            "a score per question",
            (r) => Object.assign(r.groupResults[1] ?? {}, { perQuestion: [1] }),
        ],
        ["a missing group result", (r) => r.groupResults.pop()],
        ["an added answer", (r) => r.answers.push({ ...first(r.answers), participantId: id(2) })],
        ["an answer given twice", (r) => r.answers.push(first(r.answers))],
        [
            "an answer from a stranger",
            (r) => Object.assign(first(r.answers), { participantId: id(6) }),
        ],
        ["an option that isn't there", (r) => Object.assign(first(r.answers), { option: 3 })],
        ["a question not played", (r) => Object.assign(first(r.answers), { questionIndex: 1 })],
        ["someone listed twice", (r) => r.participants.push(first(r.participants))],
        ["a phone used twice", (r) => r.participants.push({ ...first(r.participants), id: id(5) })],
        ["a renamed group", (r) => Object.assign(first(r.groups), { name: "Winners" })],
        ["ending before starting", (r) => Object.assign(r, { endedAt: 0 })],
    ])("refuses %s", (_, change) => {
        expect(changed(change)).not.toBeNull();
    });
});
