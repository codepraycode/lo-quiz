import { describe, expect, test } from "bun:test";
import { hashCredential } from "../credential";
import { newImagePath } from "../question-image";
import { newQuestion } from "../questions";
import { CLOSED, receiveSubmission, type SubmissionRow, type SubmissionStore } from "../submit";

const EXERCISE = "00000000-0000-0000-0000-000000000001";
const TOKEN = "0123456789abcdef0123456789abcdef0123";
const question = {
    ...newQuestion(),
    type: "true_false" as const,
    prompt: "Moses crossed the Jordan.",
    correct: 1,
};
const teacher = { name: "  Ada   Obi ", phone: "0803 000 0001" };

function setup({ status = "collecting", cutoff = null as string | null, saves = true } = {}) {
    const added: SubmissionRow[] = [];
    const removed: string[] = [];
    const store: SubmissionStore = {
        findExercise: async (token) =>
            token === TOKEN ? { id: EXERCISE, status, submission_cutoff: cutoff } : null,
        add: async (row) => {
            added.push(row);
            return saves ? "question-1" : null;
        },
        removeImage: async (path) => {
            removed.push(path);
        },
    };
    const send = (changes: object = {}) =>
        receiveSubmission(
            { token: TOKEN, submitter: teacher, question, picture: null, ...changes },
            store,
        );
    return { send, added, removed };
}

describe("a teacher's question", () => {
    test("arrives pending, with the sender tidied and only a hash of the key", async () => {
        const { send, added } = setup();
        const result = await send();
        if (!result.ok) throw new Error(result.problem);

        expect(added[0]).toMatchObject({
            exercise_id: EXERCISE,
            status: "pending",
            submitter_name: "Ada Obi",
            submitter_phone: "+2348030000001",
            edit_key_hash: hashCredential(result.editKey),
            image_path: null,
        });
        expect(JSON.stringify(added[0])).not.toContain(result.editKey);
    });

    test("can't choose its own status, exercise or position", async () => {
        const { send, added } = setup();
        await send({
            question: { ...question, status: "approved", exercise_id: "x", position: 1 },
        });

        expect(added[0]).toMatchObject({ status: "pending", exercise_id: EXERCISE });
        expect(added[0]).not.toHaveProperty("position");
    });

    test.each([
        ["a wrong link", {}, { token: "f".repeat(36) }],
        ["a link that isn't one", {}, { token: "../admin" }],
        ["a draft", { status: "draft" }, {}],
        ["a ready exercise", { status: "ready" }, {}],
        ["a passed cut-off", { cutoff: "2020-01-01T00:00:00Z" }, {}],
    ])("is refused with %s, saying only that it is closed", async (_, state, changes) => {
        const { send, added } = setup(state);
        expect(await send(changes)).toEqual({ ok: false, problem: CLOSED });
        expect(added).toEqual([]);
    });

    test.each([
        { submitter: { ...teacher, phone: "12345" } },
        { submitter: { ...teacher, name: "<b>" } },
        { submitter: null },
        { question: { ...question, prompt: "" } },
        { question: { ...question, correct: null } },
        { picture: newImagePath("00000000-0000-0000-0000-000000000002") },
        { picture: 7 },
    ])("is refused when something in it is wrong: %o", async (changes) => {
        const { send, added } = setup();
        expect((await send(changes)).ok).toBe(false);
        expect(added).toEqual([]);
    });

    test("that can't be saved leaves no picture behind", async () => {
        const { send, removed } = setup({ saves: false });
        const picture = newImagePath(EXERCISE);

        expect((await send({ picture })).ok).toBe(false);
        expect(removed).toEqual([picture]);
    });
});
