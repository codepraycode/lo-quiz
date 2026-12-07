// Exercises read from files. A file has the same format the cloud sends.

import { existsSync } from "node:fs";
import { readdir } from "node:fs/promises";
import { basename, dirname, extname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { type ExerciseFile, type ExercisePackage, exercisePackageSchema } from "@lo-quiz/shared";

export const IMAGE_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".webp"]);

export const isWebLink = (link: string) => /^https?:\/\//i.test(link);

export type Loaded = { ok: true; exercise: ExercisePackage } | { ok: false; problem: string };

/** The absolute path of an image named in a package, or null if it isn't allowed. */
function imagePath(folder: string, fileFolder: string, link: string): string | null {
    const path = resolve(fileFolder, link);
    const from = relative(folder, path);
    // On Windows, a path on another drive comes back absolute.
    const inside = !from.startsWith(`..${sep}`) && !isAbsolute(from);
    return inside && IMAGE_EXTENSIONS.has(extname(path).toLowerCase()) && existsSync(path)
        ? path
        : null;
}

/**
 * Reads one exercise file from the exercises folder. Image and logo paths are relative to the
 * file, and come back absolute. They must be images inside the folder.
 */
export async function loadExercise(folder: string, name: string): Promise<Loaded> {
    // A bare file name only, so no request can reach outside the folder.
    if (basename(name) !== name || !name.endsWith(".json")) {
        return { ok: false, problem: "Not an exercise file" };
    }
    const root = resolve(folder);

    let json: unknown;
    try {
        json = await Bun.file(join(root, name)).json();
    } catch {
        return { ok: false, problem: "The file can't be read as JSON" };
    }
    const parsed = exercisePackageSchema.safeParse(json);
    if (!parsed.success) {
        const issue = parsed.error.issues[0];
        return { ok: false, problem: `${issue?.path.join(".")}: ${issue?.message}` };
    }

    const exercise = parsed.data;
    const missing: string[] = [];
    const locate = (link: string | null) => {
        if (link === null || isWebLink(link)) return link;
        const path = imagePath(root, dirname(join(root, name)), link);
        if (path === null) missing.push(link);
        return path;
    };
    for (const question of exercise.questions) question.imageUrl = locate(question.imageUrl);
    exercise.branding.logoUrl = locate(exercise.branding.logoUrl);
    exercise.branding.logoWideUrl = locate(exercise.branding.logoWideUrl);

    return missing.length === 0
        ? { ok: true, exercise }
        : { ok: false, problem: `Image not found or not allowed: ${missing.join(", ")}` };
}

/** Every exercise file in the folder, with what is wrong with those that can't be played. */
export async function listExercises(folder: string): Promise<ExerciseFile[]> {
    const names = await readdir(folder).catch(() => []);
    const files = names.filter((name) => name.endsWith(".json")).sort();

    return Promise.all(
        files.map(async (file) => {
            const loaded = await loadExercise(folder, file);
            if (!loaded.ok) return { file, downloaded: false, problem: loaded.problem };
            const { title, date } = loaded.exercise.exercise;
            const questionCount = loaded.exercise.questions.length;
            return { file, downloaded: false, title, date, questionCount };
        }),
    );
}
