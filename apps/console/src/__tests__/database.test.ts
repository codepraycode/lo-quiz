import { Database } from "bun:sqlite";
import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { existsSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { actionSchema } from "@lo-quiz/shared";
import { openDatabase } from "../database";
import { load, open } from "../engine/__tests__/fixtures";
import type { Action } from "../engine/types";
import { createGame } from "../game";
import { fakeClock } from "./fake-clock";

let folder = "";
let path = "";
beforeEach(async () => {
    folder = await mkdtemp(join(tmpdir(), "loquiz-db-"));
    path = join(folder, "lo-quiz.sqlite");
});
afterEach(() => rm(folder, { recursive: true, force: true }));

const register: Action = {
    type: "register",
    participantId: "00000000-0000-0000-0000-000000000001",
    sessionToken: "token",
    fullName: "Ada Obi",
    phone: "08030000001",
};

/** A console started on this file. */
function boot(time = fakeClock()) {
    const database = openDatabase(path);
    const game = createGame({ clock: time.clock, log: database.log });
    return { database, game, time, problem: game.restore() };
}

const midQuestion = () => {
    const first = boot();
    first.game.apply(load, open, register, { type: "start" });
    first.time.advance(3000);
    return first;
};

const archived = () => {
    const db = new Database(path);
    const rows = db.query("SELECT reason, events FROM archive").all();
    db.close();
    return rows as { reason: string; events: string }[];
};

describe("saving and recovering", () => {
    test("a restarted console has the game, paused, and can go on", () => {
        const first = midQuestion();
        expect(first.game.state().phase).toBe("question_open");

        const second = boot();
        expect(second.problem).toBeNull();
        expect(second.game.state()).toMatchObject({
            phase: "paused",
            resumeTo: "question_ready",
            participants: [{ fullName: "Ada Obi", sessionToken: "token" }],
        });
        expect(second.time.pending()).toBe(0);

        second.game.apply({ type: "resume" });
        second.time.advance(3000);
        // And again, with the first recovery in the log.
        expect(boot().game.state()).toMatchObject({ phase: "paused", runs: [] });
    });

    test("a refused action is not saved", () => {
        const { game, database } = midQuestion();
        const saved = database.log.read().length;
        game.apply({ type: "next" });

        expect(database.log.read()).toHaveLength(saved);
    });

    test("if saving fails, nothing happens", () => {
        const game = createGame({
            clock: fakeClock().clock,
            log: {
                save: () => {
                    throw new Error("disk full");
                },
                read: () => [],
                archive: () => {},
                discard: () => {},
            },
        });

        expect(() => game.apply(load)).toThrow("disk full");
        expect(game.state().phase).toBe("idle");
    });

    test("a new game archives the old one and starts empty", () => {
        const { game } = midQuestion();
        game.apply({ type: "end" });
        expect(boot().game.state().phase).toBe("ended");

        game.reset();
        expect(boot().game.state().phase).toBe("idle");
        const [old] = archived();
        expect(old?.reason).toBe("new_game");
        expect(old?.events).toContain("Ada Obi");
    });

    test.each(["not json", '{"type":"explode"}', '{"type":"next"}'])(
        "a log with the entry %s is set aside",
        (entry) => {
            midQuestion().database.close();
            const db = new Database(path);
            db.run("INSERT INTO event (at, action) VALUES (0, ?)", [entry]);
            db.close();

            const restarted = boot();
            expect(restarted.problem).toBeString();
            expect(restarted.game.state().phase).toBe("idle");
            expect(archived()[0]?.reason).toBe("unreadable");
            expect(boot().problem).toBeNull();
        },
    );

    test("a file that isn't a database is kept and replaced", async () => {
        await Bun.write(path, "this is not a database".repeat(100));
        const { database, problem } = boot();

        expect(problem).toBeNull();
        expect(database.setAside).toStartWith(`${path}.damaged-`);
        expect(existsSync(database.setAside as string)).toBe(true);
    });

    test("settings are remembered", () => {
        boot().database.settings.set("wifiName", "Church Hall");
        expect(boot().database.settings.get("wifiName")).toBe("Church Hall");
    });

    // A new action must be added to the schema, or saved games could not be read back.
    test("every action can be read back", () => {
        const types: Record<Action["type"], true> = {
            load_exercise: true,
            open_lobby: true,
            register: true,
            configure: true,
            choose_group: true,
            move_participant: true,
            remove_participant: true,
            answer: true,
            start: true,
            next: true,
            pause: true,
            resume: true,
            skip: true,
            end: true,
            results_received: true,
            tick: true,
            recover: true,
        };
        const known = actionSchema.options.map((option) => option.shape.type.value);

        expect(known.sort() as string[]).toEqual(Object.keys(types).sort());
    });
});

const SESSION = open.type === "open_lobby" ? open.sessionId : "";

/** Everything on disk, the write-ahead log included. */
const onDisk = async () => {
    let all = "";
    for (const file of [path, `${path}-wal`]) {
        if (existsSync(file)) all += await Bun.file(file).text();
    }
    return all;
};

const waiting = { sessionId: SESSION, title: "T", date: "2026-12-13", record: "Ada Obi" };

describe("deleting names and phone numbers", () => {
    const ended = () => {
        const first = midQuestion();
        first.game.apply({ type: "end" });
        return first;
    };

    test("a game the cloud has is deleted by the next game, not archived", async () => {
        const { game } = ended();
        game.apply({ type: "results_received" });
        // Still on screen until then.
        expect(boot().game.state().phase).toBe("submitted");
        expect(await onDisk()).toContain("Ada Obi");

        game.reset();
        expect(archived()).toEqual([]);
        expect(boot().game.state().phase).toBe("idle");
        expect(await onDisk()).not.toContain("Ada Obi");
    });

    test("confirmed after it was archived, nothing of it is left in the file", async () => {
        const { game, database } = ended();
        database.submissions.add(waiting);
        game.reset();

        database.oldGames.forget(SESSION);
        database.submissions.remove(SESSION);
        expect(archived()).toEqual([]);
        expect(await onDisk()).not.toContain("Ada Obi");
        expect(await onDisk()).not.toContain("08030000001");
    });

    test("forgetting one session leaves the others", () => {
        const { game, database } = ended();
        game.reset();

        database.oldGames.forget("00000000-0000-0000-0000-00000000ffff");
        expect(archived()).toHaveLength(1);
    });

    test("delete old games keeps those waiting to be sent", async () => {
        const { game, database } = ended();
        database.submissions.add(waiting);
        game.reset();
        // A log that couldn't be read, with no upload to wait for.
        const db = new Database(path);
        db.run("INSERT INTO archive (archived_at, reason, events) VALUES (0, 'unreadable', ?)", [
            "Bola Ade",
        ]);
        db.close();

        expect(database.oldGames.count()).toBe(1);
        database.oldGames.deleteAll();
        expect(database.oldGames.count()).toBe(0);
        expect(archived()).toHaveLength(1);
        expect(archived()[0]?.events).toContain("Ada Obi");
        expect(await onDisk()).not.toContain("Bola Ade");
    });
});
