import { describe, expect, test } from "bun:test";
import { type ResultsRecord, sessionSettingsSchema } from "@lo-quiz/shared";
import { checkRecord, storeResults, toRows } from "../results";

const id = (n: number) => `00000000-0000-0000-0000-00000000000${n}`;
type Played = ResultsRecord["questions"][number]["question"];

const question = (n: number, type: "true_false" | "poll") =>
    ({
        id: id(n),
        type,
        category: "general" as const,
        prompt: "Sky?",
        options: ["True", "False"],
        correctIndex: type === "poll" ? null : 0,
        timeLimitS: null,
        bibleRef: null,
    }) as Played;

const record: ResultsRecord = {
    sessionId: id(8),
    exerciseId: id(9),
    consoleVersion: "1.0.0",
    deviceId: id(7),
    startedAt: 0,
    endedAt: 1000,
    settings: sessionSettingsSchema().parse({ groupCount: 2 }),
    questions: [
        { index: 0, question: question(4, "true_false"), skipped: false, eligible: { [id(1)]: 0 } },
        { index: 1, question: question(5, "poll"), skipped: false, eligible: { [id(1)]: 0 } },
    ],
    groups: [
        { id: 0, name: "Group A" },
        { id: 1, name: "Group B" },
    ],
    participants: [
        { id: id(1), fullName: "Test Player", phone: "+2348030000000", group: 0, removed: false },
    ],
    answers: [
        { participantId: id(1), questionIndex: 0, option: 0, receivedAt: 500 },
        { participantId: id(1), questionIndex: 1, option: 1, receivedAt: 600 },
    ],
    groupResults: [
        { groupIndex: 0, perQuestion: [1, null], total: 1, position: 1 },
        { groupIndex: 1, perQuestion: [null, null], total: 0, position: 2 },
    ],
};

describe("taking in results", () => {
    test("becomes rows with group names and marked answers", () => {
        const rows = toRows(record, id(6));
        expect(rows.p_session.device_id).toBe(id(6));
        expect(rows.p_session.ended_at).toBe("1970-01-01T00:00:01.000Z");
        expect(rows.p_participants[0]?.group_name).toBe("Group A");
        // A poll has nothing to be right about.
        expect(rows.p_answers.map((a) => a.is_correct)).toEqual([true, null]);
        expect(rows.p_groups.map((g) => g.group_name)).toEqual(["Group A", "Group B"]);
    });

    test("refuses what doesn't read, and what doesn't add up", () => {
        const code = (input: unknown) => {
            const result = checkRecord(input);
            return result.ok ? "ok" : !result.answer.body.ok && result.answer.body.code;
        };
        expect(code(record)).toBe("ok");
        expect(code({ hello: 1 })).toBe("invalid_payload");
        const cheated = structuredClone(record);
        Object.assign(cheated.groupResults[0] as object, { total: 5 });
        expect(code(cheated)).toBe("inconsistent_results");
    });

    test("says what the database made of it", async () => {
        const answerFor = async (stored: "received" | "unknown_exercise" | "wrong_exercise") =>
            (await storeResults(record, id(7), async () => stored)).body;
        expect(await answerFor("received")).toEqual({ ok: true, data: { received: true } });
        expect(await answerFor("unknown_exercise")).toMatchObject({ code: "not_available" });
        expect(await answerFor("wrong_exercise")).toMatchObject({ code: "inconsistent_results" });
    });
});
