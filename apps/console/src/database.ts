// The laptop's SQLite file (spec §7.2): remembered settings, the current and earlier games'
// actions, and results waiting for the cloud.

import { Database } from "bun:sqlite";
import { renameSync } from "node:fs";
import { actionSchema } from "@lo-quiz/shared";
import type { SavedAction } from "./engine/recovery";
import type { OldGames, Settings, Submission, Submissions } from "./store";

export type GameLog = {
    /** Adds accepted actions, all or none. */
    save(actions: readonly SavedAction[]): void;
    /** The current game's actions. Throws if any can't be understood. */
    read(): SavedAction[];
    /** Moves the current game aside, as it is, and starts an empty log. */
    archive(reason: "new_game" | "unreadable", at: number): void;
    /** Deletes the current game, once the cloud has it. */
    discard(): void;
};

function connect(path: string) {
    const db = new Database(path, { create: true, strict: true });
    // Safe if the program dies. A power cut may lose the last writes, which keeps saving fast.
    db.run("PRAGMA journal_mode = WAL");
    db.run("PRAGMA synchronous = NORMAL");
    // Deleted names and phone numbers are overwritten, not just unlinked.
    db.run("PRAGMA secure_delete = ON");
    db.run("CREATE TABLE IF NOT EXISTS setting (key TEXT PRIMARY KEY, value TEXT NOT NULL)");
    db.run(`CREATE TABLE IF NOT EXISTS event (
        seq INTEGER PRIMARY KEY, at INTEGER NOT NULL, action TEXT NOT NULL)`);
    db.run(`CREATE TABLE IF NOT EXISTS archive (
        id INTEGER PRIMARY KEY, archived_at INTEGER NOT NULL, reason TEXT NOT NULL,
        events TEXT NOT NULL)`);
    db.run(`CREATE TABLE IF NOT EXISTS submission (
        session_id TEXT PRIMARY KEY, title TEXT NOT NULL, date TEXT NOT NULL,
        record TEXT NOT NULL, attempts INTEGER NOT NULL DEFAULT 0, last_error TEXT,
        refused INTEGER NOT NULL DEFAULT 0)`);
    return db;
}

/** Opens the file. One that isn't a readable database is kept aside and replaced. */
export function openDatabase(path: string) {
    let db: Database;
    let setAside: string | null = null;
    try {
        db = connect(path);
    } catch (error) {
        const code = (error as { code?: string }).code;
        // Anything else (no permission, disk full) must not cost the file its place.
        if (code !== "SQLITE_NOTADB" && code !== "SQLITE_CORRUPT") throw error;
        setAside = `${path}.damaged-${Date.now()}`;
        renameSync(path, setAside);
        db = connect(path);
    }

    const settings: Settings = {
        get: (key) =>
            db
                .query<{ value: string }, [string]>("SELECT value FROM setting WHERE key = ?")
                .get(key)?.value ?? null,
        set: (key, value) => {
            db.run("INSERT OR REPLACE INTO setting (key, value) VALUES (?, ?)", [key, value]);
        },
    };

    // The write-ahead log still holds what was there before a delete, so empty it too.
    const scrub = () => {
        db.run("PRAGMA wal_checkpoint(TRUNCATE)");
    };

    const rows = () =>
        db
            .query<{ at: number; action: string }, []>("SELECT at, action FROM event ORDER BY seq")
            .all();

    const log: GameLog = {
        save: db.transaction((actions: readonly SavedAction[]) => {
            for (const { action, at } of actions) {
                db.run("INSERT INTO event (at, action) VALUES (?, ?)", [
                    at,
                    JSON.stringify(action),
                ]);
            }
        }),
        read: () =>
            rows().map(({ at, action }) => ({
                at,
                action: actionSchema.parse(JSON.parse(action)),
            })),
        archive: db.transaction((reason: string, at: number) => {
            const events = rows();
            if (events.length === 0) return;
            db.run("INSERT INTO archive (archived_at, reason, events) VALUES (?, ?, ?)", [
                at,
                reason,
                JSON.stringify(events),
            ]);
            db.run("DELETE FROM event");
        }),
        discard: () => {
            db.run("DELETE FROM event");
            scrub();
        },
    };

    // A session's id is random and part of its saved actions, so searching the text finds its
    // game, even in a log that can't be read.
    const NONE_WAITING = `FROM archive WHERE NOT EXISTS (
        SELECT 1 FROM submission WHERE instr(archive.events, submission.session_id) > 0)`;
    const oldGames: OldGames = {
        forget: (sessionId) => {
            db.run("DELETE FROM archive WHERE instr(events, ?) > 0", [sessionId]);
            scrub();
        },
        count: () =>
            db.query<{ n: number }, []>(`SELECT count(*) AS n ${NONE_WAITING}`).get()?.n ?? 0,
        deleteAll: () => {
            db.run(`DELETE ${NONE_WAITING}`);
            scrub();
        },
    };

    type Row = Omit<Submission, "refused"> & { refused: number };
    const submissions: Submissions = {
        add: ({ sessionId, title, date, record }) => {
            db.run(
                "INSERT OR IGNORE INTO submission (session_id, title, date, record) VALUES (?, ?, ?, ?)",
                [sessionId, title, date, record],
            );
        },
        list: () =>
            db
                .query<Row, []>(
                    `SELECT session_id AS sessionId, title, date, record, attempts,
                        last_error AS problem, refused FROM submission ORDER BY rowid`,
                )
                .all()
                .map((row) => ({ ...row, refused: row.refused === 1 })),
        failed: (sessionId, problem, refused) => {
            db.run(
                "UPDATE submission SET attempts = attempts + 1, last_error = ?, refused = ? WHERE session_id = ?",
                [problem, refused ? 1 : 0, sessionId],
            );
        },
        retryRefused: () => {
            db.run("UPDATE submission SET refused = 0");
        },
        remove: (sessionId) => {
            db.run("DELETE FROM submission WHERE session_id = ?", [sessionId]);
            scrub();
        },
    };

    return { settings, log, submissions, oldGames, setAside, close: () => db.close() };
}
