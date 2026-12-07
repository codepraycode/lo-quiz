import { afterEach, describe, expect, test } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { type ResultsRecord, resultsProblem, resultsRecordSchema } from "@lo-quiz/shared";
import type { Cloud } from "../cloud";
import { openDatabase } from "../database";
import type { Action } from "../engine/types";
import { createGame } from "../game";
import { memorySubmissions, noOldGames, type Submissions } from "../store";
import { createUploads } from "../uploads";
import { fakeClock } from "./fake-clock";

const DEVICE = "00000000-0000-0000-0000-00000000000d";
const sample = await Bun.file(join(import.meta.dir, "../../sample/sample-exercise.json")).json();
const folders: string[] = [];
afterEach(async () => {
    for (const folder of folders.splice(0)) await rm(folder, { recursive: true, force: true });
});

type PostReply = Awaited<ReturnType<Cloud["post"]>>;
const accepted: PostReply = { ok: true, data: { received: true } };
const offline: PostReply = { ok: false, code: null, problem: "No internet." };

type Setup = {
    downloaded?: boolean;
    store?: Submissions;
    resultsDir?: string;
    /** The real file, in place of memory. */
    database?: ReturnType<typeof openDatabase>;
};

function setup({ downloaded = true, store, resultsDir = "", database }: Setup = {}) {
    const time = fakeClock();
    const game = createGame({ clock: time.clock, log: database?.log });
    const queue = store ?? database?.submissions ?? memorySubmissions();
    const cloudSide = { reply: offline as PostReply };
    const posts: { path: string; record: ResultsRecord }[] = [];
    const delays: number[] = [];
    const cloud = {
        deviceId: () => DEVICE,
        post: async (path: string, body: string) => {
            posts.push({ path, record: resultsRecordSchema.parse(JSON.parse(body)) });
            return cloudSide.reply;
        },
    } as Partial<Cloud> as Cloud;
    const uploads = createUploads({
        game,
        cloud,
        store: queue,
        oldGames: database?.oldGames ?? noOldGames,
        isDownloaded: () => downloaded,
        resultsDir,
        consoleVersion: "1.0.0",
        schedule: (_, ms) => {
            delays.push(ms);
            return () => {};
        },
    });
    return { game, time, uploads, cloudSide, posts, delays, store: queue };
}

const must = (game: ReturnType<typeof createGame>, ...actions: Action[]) => {
    const applied = game.apply(...actions);
    if (!applied.ok) throw new Error(applied.code);
};

/** Two players, one question answered, then the host ends the game. */
function playAndEnd({ game, time }: Pick<ReturnType<typeof setup>, "game" | "time">, n = 1) {
    must(
        game,
        { type: "load_exercise", package: sample },
        {
            type: "open_lobby",
            sessionId: `00000000-0000-0000-0000-00000000000${n}`,
            settings: { groupCount: 2 },
        },
    );
    for (const i of [1, 2]) {
        must(game, {
            type: "register",
            participantId: `00000000-0000-0000-000${n}-00000000000${i}`,
            sessionToken: `token-${i}`,
            fullName: `Test Player ${"ABCDEFG"[i - 1]}`,
            phone: `0803000000${i}`,
        });
    }
    must(game, { type: "start" });
    for (let i = 0; i < 20 && game.state().phase !== "question_open"; i++) time.advance(1000);
    must(game, {
        type: "answer",
        participantId: `00000000-0000-0000-000${n}-000000000001`,
        questionIndex: 0,
        option: 1,
    });
    must(game, { type: "end" });
}

describe("sending results", () => {
    test("sends a record the cloud's re-check accepts, then forgets it", async () => {
        const all = setup();
        all.cloudSide.reply = accepted;
        playAndEnd(all);
        await all.uploads.send();

        expect(all.posts).toHaveLength(1);
        const [{ path, record }] = all.posts as [(typeof all.posts)[number]];
        expect(path).toBe(`/api/console/sessions/${record.sessionId}/results`);
        expect(record.deviceId).toBe(DEVICE);
        expect(record.participants).toHaveLength(2);
        expect(resultsProblem(record)).toBeNull();
        expect(all.store.list()).toEqual([]);
        expect(all.game.state().phase).toBe("submitted");
        expect(all.uploads.list()).toEqual({ sent: true, waiting: [] });
    });

    test("a full game, played to the end, passes the re-check too", async () => {
        const all = setup();
        all.cloudSide.reply = accepted;
        const { game, time } = all;
        must(
            game,
            { type: "load_exercise", package: sample },
            { type: "open_lobby", sessionId: "00000000-0000-0000-0000-000000000009", settings: {} },
        );
        for (let i = 1; i <= 7; i++) {
            must(game, {
                type: "register",
                participantId: `00000000-0000-0000-0000-0000000000a${i}`,
                sessionToken: `t${i}`,
                fullName: `Test Player ${"ABCDEFG"[i - 1]}`,
                phone: `0803000001${i}`,
            });
        }
        must(game, { type: "start" });
        for (let tick = 0; tick < 2000 && game.state().phase !== "ended"; tick++) {
            const state = game.state();
            if (state.phase === "question_open") {
                const index = state.runs.length - 1;
                const run = state.runs[index];
                for (const [n, id] of Object.keys(run?.eligible ?? {}).entries()) {
                    if (n % 3 !== 2 && !run?.answers[id]) {
                        game.apply({
                            type: "answer",
                            participantId: id,
                            questionIndex: index,
                            option: n % 2,
                        });
                    }
                }
            }
            time.advance(1000);
        }
        await all.uploads.send();

        const record = all.posts[0]?.record;
        expect(record?.questions).toHaveLength(sample.questions.length);
        expect(record && resultsProblem(record)).toBeNull();
    });

    test("keeps it and waits longer each time while offline", async () => {
        const all = setup();
        playAndEnd(all);
        await all.uploads.send();
        await all.uploads.send();
        await all.uploads.send();

        expect(all.delays).toEqual([5000, 10_000, 20_000]);
        expect(all.uploads.list().waiting[0]).toMatchObject({
            refused: false,
            problem: "No internet.",
        });
        expect(all.game.state().phase).toBe("ended");
    });

    test("a refusal isn't retried until the host asks", async () => {
        const all = setup();
        all.cloudSide.reply = { ok: false, code: "inconsistent_results", problem: "No." };
        playAndEnd(all);
        await all.uploads.send();
        await all.uploads.send();
        expect(all.posts).toHaveLength(1);
        expect(all.delays).toEqual([]);
        expect(all.uploads.list().waiting[0]?.refused).toBe(true);

        all.cloudSide.reply = accepted;
        await all.uploads.retry();
        expect(all.store.list()).toEqual([]);
    });

    test("nothing is sent while the next game is under way", async () => {
        const all = setup();
        playAndEnd(all);
        await all.uploads.send();
        all.game.reset();
        await all.uploads.send();
        const before = all.posts.length;

        must(
            all.game,
            { type: "load_exercise", package: sample },
            { type: "open_lobby", sessionId: "00000000-0000-0000-0000-000000000002", settings: {} },
        );
        all.cloudSide.reply = accepted;
        await all.uploads.send();
        expect(all.posts).toHaveLength(before);

        // The next quiet moment sends it, with no one asking.
        must(all.game, { type: "end" });
        await Bun.sleep(0);
        expect(all.store.list()).toEqual([]);
    });

    test("a game from an exercise file is not queued", async () => {
        const all = setup({ downloaded: false });
        playAndEnd(all);
        await all.uploads.send();
        expect(all.posts).toEqual([]);
        expect(all.store.list()).toEqual([]);
    });

    test("the queue survives a restart", async () => {
        const folder = await mkdtemp(join(tmpdir(), "loquiz-uploads-"));
        folders.push(folder);
        const first = openDatabase(join(folder, "q.sqlite"));
        const before = setup({ store: first.submissions });
        playAndEnd(before);
        await before.uploads.send();
        first.close();

        const second = openDatabase(join(folder, "q.sqlite"));
        const after = setup({ store: second.submissions });
        expect(second.submissions.list()[0]).toMatchObject({ attempts: 1, refused: false });
        after.cloudSide.reply = accepted;
        await after.uploads.send();
        expect(second.submissions.list()).toEqual([]);
        second.close();
    });

    test.each([
        ["the finished game is still on screen", false],
        ["a new game was started first", true],
    ])("once the cloud has it, no copy stays on the laptop: %s", async (_, newGameFirst) => {
        const folder = await mkdtemp(join(tmpdir(), "loquiz-forget-"));
        folders.push(folder);
        const path = join(folder, "q.sqlite");
        const database = openDatabase(path);
        const all = setup({ database });
        playAndEnd(all);
        await all.uploads.send();
        if (newGameFirst) all.game.reset();

        all.cloudSide.reply = accepted;
        await all.uploads.send();
        if (!newGameFirst) all.game.reset();

        expect(database.submissions.list()).toEqual([]);
        expect(database.log.read()).toEqual([]);
        expect(database.oldGames.count()).toBe(0);
        for (const file of [path, `${path}-wal`]) {
            expect(await Bun.file(file).text()).not.toContain("Test Player");
        }
        database.close();
    });

    test("saves a file named for the exercise, never over another game's", async () => {
        const folder = await mkdtemp(join(tmpdir(), "loquiz-results-"));
        folders.push(folder);
        const all = setup({ resultsDir: folder });
        playAndEnd(all, 1);
        all.game.reset();
        playAndEnd(all, 2);
        await all.uploads.send();

        const paths: string[] = [];
        for (const { sessionId } of all.store.list()) {
            paths.push((await all.uploads.save(sessionId)) ?? "");
        }
        expect(paths[0]).toBe(join(folder, "lo-quiz-results-sample-exercise-2026-12-06.json"));
        expect(paths[1]).not.toBe(paths[0]);
        const saved = resultsRecordSchema.parse(await Bun.file(paths[0] ?? "").json());
        expect(resultsProblem(saved)).toBeNull();
        expect(await all.uploads.save("00000000-0000-0000-0000-00000000ffff")).toBeNull();
    });
});
