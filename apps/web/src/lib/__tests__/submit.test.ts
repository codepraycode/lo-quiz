import { describe, expect, test } from "bun:test";
import { hashCredential } from "../credential";
import { newImagePath } from "../question-image";
import { newQuestion } from "../questions";
import {
    CLOSED,
    changeSubmission,
    ownQuestions,
    receiveSubmission,
    type SubmissionRow,
    type SubmissionStore,
} from "../submit";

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
        findPending: async () => [],
        change: async () => false,
        imageLink: async () => null,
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

describe("a teacher's own questions", () => {
    const ID = "00000000-0000-0000-0000-00000000000a";
    const key = { id: ID, editKey: "the-right-key" };
    const old = newImagePath(EXERCISE);

    function mine({ status = "collecting", pending = true } = {}) {
        const changes: object[] = [];
        const removed: string[] = [];
        const stored = {
            id: ID,
            hash: hashCredential(key.editKey),
            image_path: old,
            row: {
                type: "true_false",
                category: "general",
                prompt: "Mine",
                options: ["True", "False"],
                correct_index: 0,
                time_limit_s: null,
                bible_ref: null,
            },
        };
        const store: SubmissionStore = {
            findExercise: async () => ({ id: EXERCISE, status, submission_cutoff: null }),
            add: async () => null,
            removeImage: async (path) => {
                removed.push(path);
            },
            // Deliberately careless, so the rules have to check the key themselves.
            findPending: async () => (pending ? [stored] : []),
            change: async (_, __, values) => {
                changes.push(values);
                return true;
            },
            imageLink: async (path) => `https://files.example.com/${path}`,
        };
        const edit = (changed: object = {}) =>
            changeSubmission(
                { token: TOKEN, key, question, picture: undefined, ...changed },
                store,
            );
        const list = (keys: unknown = [key]) => ownQuestions({ token: TOKEN, keys }, store);
        return { edit, list, changes, removed };
    }

    test("are shown to whoever holds their key, with the picture", async () => {
        const [found] = await mine().list();
        expect(found).toMatchObject({ id: ID, values: { prompt: "Mine" } });
        expect(found?.imageUrl).toContain(old);
    });

    test("are not shown for the id alone, or once submissions close", async () => {
        expect(await mine().list([{ id: ID, editKey: "a-guess" }])).toEqual([]);
        expect(await mine().list("nonsense")).toEqual([]);
        expect(await mine({ status: "ready" }).list()).toEqual([]);
    });

    test("can be changed, keeping the picture unless told otherwise", async () => {
        const { edit, changes, removed } = mine();
        expect(await edit()).toBeNull();
        expect(changes[0]).toMatchObject({ prompt: question.prompt });
        expect(changes[0]).not.toHaveProperty("image_path");
        expect(changes[0]).not.toHaveProperty("status");
        expect(removed).toEqual([]);

        const picture = newImagePath(EXERCISE);
        expect(await edit({ picture })).toBeNull();
        expect(removed).toEqual([old]);
    });

    test("can't be changed with a wrong key, after review or after closing", async () => {
        for (const [setUp, changed] of [
            [{}, { key: { id: ID, editKey: "a-guess" } }],
            [{ pending: false }, {}],
            [{ status: "ready" }, {}],
        ] as const) {
            const { edit, changes } = mine(setUp);
            expect(await edit(changed)).toBeString();
            expect(changes).toEqual([]);
        }
    });
});
