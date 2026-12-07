// The laptop's SQLite file (spec §7.2): remembered settings, the current game's actions and
// results waiting for the cloud.

import { Database } from "bun:sqlite";
import { renameSync } from "node:fs";
import { actionSchema } from "@lo-quiz/shared";
import type { SavedAction } from "./engine/recovery";
import type { Settings, Submission, Submissions } from "./store";

export type GameLog = {
    /** Adds accepted actions, all or none. */
    save(actions: readonly SavedAction[]): void;
    /** The current game's actions. Throws if any can't be understood. */
    read(): SavedAction[];
    /** Moves the current game aside, as it is, and starts an empty log. */
    archive(reason: "new_game" | "unreadable", at: number): void;
};

function connect(path: string) {
    const db = new Database(path, { create: true, strict: true });
    // Safe if the program dies. A power cut may lose the last writes, which keeps saving fast.
    db.run("PRAGMA journal_mode = WAL");
    db.run("PRAGMA synchronous = NORMAL");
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
        },
    };

    return { settings, log, submissions, setAside, close: () => db.close() };
}
