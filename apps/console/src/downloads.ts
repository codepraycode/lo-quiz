// Exercises downloaded from the cloud (spec §5.3). Each has a folder holding package.json and
// its images, so the same loader reads them as reads exercise files.
// Only ever called between games.

import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, readdir, rename, rm } from "node:fs/promises";
import { extname, join } from "node:path";
import {
    type CloudExercisesReply,
    type ExerciseFile,
    exerciseListSchema,
    exercisePackageSchema,
} from "@lo-quiz/shared";
import { z } from "zod";
import { type Cloud, isSafe } from "./cloud";
import { IMAGE_EXTENSIONS, type Loaded, loadExercise } from "./exercises";

const FILE = "package.json";
// The cloud's storage accepts far less than this.
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const TIMEOUT_MS = 30_000;

type Available = Omit<Extract<CloudExercisesReply, { ok: true }>, "ok">;

type Options = {
    cloud: Cloud;
    folder: string;
    fetch?: (url: string, init: RequestInit) => Promise<Response>;
};

// An id is also a folder name, so nothing else is allowed.
const isId = (id: string) => z.guid().safeParse(id).success;

export function createDownloads({ cloud, folder, fetch = globalThis.fetch }: Options) {
    let downloading = false;

    const load = (id: string) => loadExercise(join(folder, id), FILE);

    async function savedIds(): Promise<string[]> {
        if (!folder) return [];
        const names = await readdir(folder).catch(() => []);
        const ids = names.filter(isId);
        // A folder without a package is a download that never finished.
        const finished = await Promise.all(
            ids.map((id) => Bun.file(join(folder, id, FILE)).exists()),
        );
        return ids.filter((_, i) => finished[i]);
    }

    /** Why downloaded exercises may not be played, or undefined if they may (spec §5.2). */
    async function blocked(): Promise<string | undefined> {
        const { usable } = await cloud.status();
        // The Cloud panel gives the reason, so it isn't repeated on every exercise.
        return usable ? undefined : "Can't be played until the cloud confirms this laptop.";
    }

    /** Saves one image beside the package and returns its file name. */
    async function saveImage(link: string, into: string): Promise<string> {
        const url = new URL(link);
        const extension = extname(url.pathname).toLowerCase();
        if (!isSafe(url) || !IMAGE_EXTENSIONS.has(extension)) throw new Error("Not an image link");
        // The signed link is its own permission: the credential is not sent with it.
        const response = await fetch(url.href, { signal: AbortSignal.timeout(TIMEOUT_MS) });
        if (!response.ok) throw new Error(`Image answered ${response.status}`);
        const bytes = await response.arrayBuffer();
        if (bytes.byteLength > MAX_IMAGE_BYTES) throw new Error("Image is too big");
        const name = `${randomUUID()}${extension}`;
        await Bun.write(join(into, name), bytes);
        return name;
    }

    async function save(id: string): Promise<string[]> {
        const reply = await cloud.read(
            `/api/console/exercises/${id}/package`,
            exercisePackageSchema,
        );
        if (!reply.ok) return [reply.problem];
        const exercise = reply.data;
        if (exercise.exercise.id !== id) return ["The cloud sent a different exercise."];

        const into = join(folder, id);
        await mkdir(into, { recursive: true });
        const saved: string[] = [];
        const image = async (link: string) => {
            const name = await saveImage(link, into);
            saved.push(name);
            return name;
        };

        try {
            for (const question of exercise.questions) {
                if (question.imageUrl) question.imageUrl = await image(question.imageUrl);
            }
            // A missing logo must never stop a game.
            const { branding } = exercise;
            for (const key of ["logoUrl", "logoWideUrl"] as const) {
                const link = branding[key];
                if (link) branding[key] = await image(link).catch(() => null);
            }
            // Written aside and moved into place: until then the earlier copy still plays.
            await Bun.write(join(into, `${FILE}.new`), JSON.stringify(exercise));
            await rename(join(into, `${FILE}.new`), join(into, FILE));
        } catch (error) {
            console.error("A download failed:", error);
            for (const name of saved) await rm(join(into, name), { force: true });
            return ["Couldn't save the exercise and its pictures. Try again."];
        }

        // Pictures left over from the earlier copy.
        const keep = new Set([FILE, ...saved]);
        for (const name of await readdir(into)) {
            if (!keep.has(name)) await rm(join(into, name), { force: true });
        }
        return [];
    }

    return {
        has: (id: string) => folder !== "" && isId(id) && existsSync(join(folder, id, FILE)),

        async list(): Promise<ExerciseFile[]> {
            const ids = await savedIds();
            if (ids.length === 0) return [];
            const why = await blocked();
            const entries = await Promise.all(
                ids.map(async (id): Promise<ExerciseFile> => {
                    const loaded = await load(id);
                    const entry = { file: id, downloaded: true };
                    if (!loaded.ok) return { ...entry, problem: loaded.problem };
                    const { title, date } = loaded.exercise.exercise;
                    const questionCount = loaded.exercise.questions.length;
                    return { ...entry, title, date, questionCount, ...(why && { blocked: why }) };
                }),
            );
            // Newest lesson first.
            const dateOf = (e: ExerciseFile) => ("date" in e ? e.date : "");
            return entries.sort((a, b) => dateOf(b).localeCompare(dateOf(a)));
        },

        async load(id: string): Promise<Loaded> {
            if (!isId(id)) return { ok: false, problem: "Not a downloaded exercise" };
            const why = await blocked();
            return why ? { ok: false, problem: why } : load(id);
        },

        async available(): Promise<Available> {
            const nothing = { usable: false, exercises: [], problems: [] };
            if (!(await cloud.status()).activated) return nothing;
            const reply = await cloud.read("/api/console/exercises", exerciseListSchema);
            if (!reply.ok) {
                // Asking may be what found the laptop revoked.
                const { usable } = await cloud.status();
                return usable ? { usable, exercises: [], problems: [reply.problem] } : nothing;
            }

            const saved = new Set(await savedIds());
            const exercises = await Promise.all(
                reply.data.map(async (exercise) => {
                    const loaded = saved.has(exercise.id) ? await load(exercise.id) : null;
                    const downloadedVersion = loaded?.ok ? loaded.exercise.packageVersion : null;
                    return { ...exercise, downloadedVersion };
                }),
            );
            return { usable: true, exercises, problems: [] };
        },

        async download(id: string): Promise<{ problems: string[] }> {
            if (!folder || !isId(id)) return { problems: ["That exercise can't be downloaded."] };
            if (downloading) return { problems: ["Another download is under way."] };
            downloading = true;
            try {
                return { problems: await save(id) };
            } catch (error) {
                console.error("A download failed:", error);
                return { problems: ["Couldn't save the exercise. Check the disk space."] };
            } finally {
                downloading = false;
            }
        },
    };
}
export type Downloads = ReturnType<typeof createDownloads>;
