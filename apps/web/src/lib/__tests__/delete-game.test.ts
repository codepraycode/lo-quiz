import { describe, expect, test } from "bun:test";
import { deleteGame } from "../delete-game";

const EXERCISE = "00000000-0000-0000-0000-000000000001";
const SESSION = "00000000-0000-0000-0000-000000000002";

/** A stand-in for the database that records what was asked and answers with `rows`. */
function database(reply: { rows?: { id: string }[]; error?: string }) {
    const calls: string[] = [];
    const query = {
        delete() {
            calls.push("delete");
            return query;
        },
        eq(column: string, value: string) {
            calls.push(`${column}=${value}`);
            return query;
        },
        neq(column: string, value: string) {
            calls.push(`${column}!=${value}`);
            return query;
        },
        async select() {
            return {
                data: reply.rows ?? [],
                error: reply.error ? { message: reply.error } : null,
            };
        },
    };
    const client = {
        from(table: string) {
            calls.push(`from ${table}`);
            return query;
        },
    };
    return { calls, client: client as never };
}

describe("deleting a game", () => {
    test("removes the session, which takes its names, numbers and answers with it", async () => {
        const { client, calls } = database({ rows: [{ id: SESSION }] });
        expect(await deleteGame(client, EXERCISE, SESSION)).toBe(true);
        expect(calls).toContain("from session");
        expect(calls).toContain(`id=${SESSION}`);
    });

    test("only a game of this exercise, and never one that is live", async () => {
        const { client, calls } = database({ rows: [] });
        expect(await deleteGame(client, EXERCISE, SESSION)).toBe(false);
        expect(calls).toContain(`exercise_id=${EXERCISE}`);
        expect(calls).toContain("status!=live");
    });

    test("a database failure is reported, not hidden", async () => {
        const { client } = database({ error: "offline" });
        await expect(deleteGame(client, EXERCISE, SESSION)).rejects.toThrow("offline");
    });
});
