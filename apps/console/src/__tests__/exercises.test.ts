import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { mkdir, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { listExercises, loadExercise } from "../exercises";

const sample = await Bun.file(join(import.meta.dir, "../../sample/sample-exercise.json")).json();
const withImage = (imageUrl: string) => ({
    ...sample,
    questions: [{ ...sample.questions[0], imageUrl }],
});

let root = "";
let folder = "";

beforeAll(async () => {
    root = await mkdtemp(join(tmpdir(), "loquiz-"));
    folder = join(root, "exercises");
    await mkdir(join(folder, "images"), { recursive: true });
    const files: Record<string, unknown> = {
        "good.json": sample,
        "with-image.json": withImage("images/ark.png"),
        "outside.json": withImage("../secret.png"),
        "not-an-image.json": withImage("good.json"),
        "missing.json": withImage("images/none.png"),
        "invalid.json": { ...sample, questions: [] },
    };
    for (const [name, content] of Object.entries(files)) {
        await Bun.write(join(folder, name), JSON.stringify(content));
    }
    await Bun.write(join(folder, "broken.json"), "{");
    await Bun.write(join(folder, "images/ark.png"), "png");
    await Bun.write(join(root, "secret.png"), "secret");
});
afterAll(() => rm(root, { recursive: true, force: true }));

describe("exercise files", () => {
    test("the sample exercise can be played", async () => {
        const loaded = await loadExercise(folder, "good.json");
        expect(loaded).toMatchObject({ ok: true, exercise: { questions: { length: 4 } } });
    });

    test("image paths become full paths inside the folder", async () => {
        const loaded = await loadExercise(folder, "with-image.json");
        expect(loaded).toMatchObject({
            exercise: { questions: [{ imageUrl: join(folder, "images/ark.png") }] },
        });
    });

    test.each(["outside.json", "not-an-image.json", "missing.json", "invalid.json", "broken.json"])(
        "%s is refused",
        async (name) => {
            expect(await loadExercise(folder, name)).toMatchObject({ ok: false });
        },
    );

    test.each(["../secret.png", "images/ark.png", "../exercises/good.json", "nothing.json"])(
        "can't load %s",
        async (name) => {
            expect(await loadExercise(folder, name)).toMatchObject({ ok: false });
        },
    );

    test("lists every file, saying what is wrong", async () => {
        const list = await listExercises(folder);

        expect(list).toContainEqual({
            file: "good.json",
            downloaded: false,
            title: "Sample exercise",
            date: "2026-12-06",
            questionCount: 4,
        });
        expect(list.filter((entry) => "problem" in entry)).toHaveLength(5);
    });

    test("a folder that isn't there is just empty", async () => {
        expect(await listExercises(join(root, "nowhere"))).toEqual([]);
    });
});
