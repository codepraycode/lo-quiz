import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { z } from "zod";
import type { Cloud } from "../cloud";
import { createDownloads } from "../downloads";

const ID = "11111111-1111-1111-1111-111111111111";
const PICTURE = "https://files.example.com/q.png?token=abc";

const pack = (version: number, changes: { imageUrl?: string; logoUrl?: string } = {}) => ({
    packageVersion: version,
    exercise: { id: ID, title: `Version ${version}`, date: "2026-12-13", groupMin: 2, groupMax: 4 },
    questions: [
        {
            id: "22222222-2222-2222-2222-222222222222",
            type: "multiple_choice",
            category: "general",
            prompt: "Who built the ark?",
            options: ["Noah", "Moses"],
            correctIndex: 0,
            imageUrl: changes.imageUrl ?? null,
        },
    ],
    branding: { churchName: "Sample Parish", logoUrl: changes.logoUrl ?? null },
});

let folder = "";
beforeEach(async () => {
    folder = await mkdtemp(join(tmpdir(), "loquiz-downloads-"));
});
afterEach(() => rm(folder, { recursive: true, force: true }));

function setup() {
    const cloudSide = { pack: pack(1) as unknown, usable: true, activated: true, pictures: true };
    const asked: string[] = [];
    const cloud: Cloud = {
        status: async () => ({
            activated: cloudSide.activated,
            usable: cloudSide.usable,
            problems: cloudSide.usable ? [] : ["Revoked."],
            warnings: [],
            updateUrl: null,
        }),
        check: () => cloud.status(),
        activate: () => cloud.status(),
        post: async () => ({ ok: false, code: null, problem: "Not used." }),
        deviceId: () => null,
        async read<Data>(path: string, schema: z.ZodType<Data>) {
            asked.push(path);
            const body = path.endsWith("/package")
                ? cloudSide.pack
                : [{ id: ID, title: "T", date: "2026-12-13", questionCount: 1, packageVersion: 2 }];
            const parsed = schema.safeParse(body);
            return parsed.success
                ? { ok: true as const, data: parsed.data }
                : { ok: false as const, problem: "Not understood." };
        },
    };
    const downloads = createDownloads({
        cloud,
        folder,
        fetch: async (url) => {
            asked.push(url);
            return cloudSide.pictures ? new Response("picture") : new Response("", { status: 404 });
        },
    });
    return { downloads, cloudSide, asked };
}

const filesOf = () => readdir(join(folder, ID));

describe("downloading an exercise", () => {
    test("saves the package and its pictures, and plays from them", async () => {
        const { downloads, cloudSide } = setup();
        cloudSide.pack = pack(1, { imageUrl: PICTURE, logoUrl: PICTURE });

        expect(await downloads.download(ID)).toEqual({ problems: [] });

        expect(await downloads.list()).toEqual([
            {
                file: ID,
                downloaded: true,
                title: "Version 1",
                date: "2026-12-13",
                questionCount: 1,
            },
        ]);
        const loaded = await downloads.load(ID);
        if (!loaded.ok) throw new Error(loaded.problem);
        const picture = loaded.exercise.questions[0]?.imageUrl ?? "";
        expect(picture.startsWith(join(folder, ID))).toBe(true);
        expect(await Bun.file(picture).text()).toBe("picture");
        // No signed link is left behind.
        expect(await Bun.file(join(folder, ID, "package.json")).text()).not.toContain("token=");
        expect(await filesOf()).toHaveLength(3);
    });

    test("a refresh replaces the copy and drops old pictures", async () => {
        const { downloads, cloudSide } = setup();
        cloudSide.pack = pack(1, { imageUrl: PICTURE });
        await downloads.download(ID);
        cloudSide.pack = pack(2);
        await downloads.download(ID);

        expect((await downloads.list())[0]).toMatchObject({ title: "Version 2" });
        expect(await filesOf()).toEqual(["package.json"]);
    });

    test("a picture that fails leaves the earlier copy as it was", async () => {
        const { downloads, cloudSide } = setup();
        await downloads.download(ID);
        cloudSide.pack = pack(2, { imageUrl: PICTURE });
        cloudSide.pictures = false;

        expect((await downloads.download(ID)).problems).toHaveLength(1);
        expect((await downloads.list())[0]).toMatchObject({ title: "Version 1" });
        expect(await filesOf()).toEqual(["package.json"]);
    });

    test("a logo that fails is left out, not fatal", async () => {
        const { downloads, cloudSide } = setup();
        cloudSide.pack = pack(1, { logoUrl: PICTURE });
        cloudSide.pictures = false;
        expect(await downloads.download(ID)).toEqual({ problems: [] });
    });

    test("never fetches a picture over plain http or by an odd name", async () => {
        const { downloads, cloudSide, asked } = setup();
        for (const link of ["http://files.example.com/q.png", "https://files.example.com/q.svg"]) {
            cloudSide.pack = pack(1, { imageUrl: link });
            expect((await downloads.download(ID)).problems).toHaveLength(1);
            expect(asked).not.toContain(link);
        }
        // Nothing half done is listed.
        expect(await downloads.list()).toEqual([]);
    });

    test("an id can't reach outside the folder", async () => {
        const { downloads, asked } = setup();
        expect((await downloads.download("../..")).problems).toHaveLength(1);
        expect((await downloads.load("../..")).ok).toBe(false);
        expect(asked).toEqual([]);
    });

    test("a laptop that isn't confirmed can't play what it downloaded", async () => {
        const { downloads, cloudSide } = setup();
        await downloads.download(ID);

        cloudSide.usable = false;
        expect((await downloads.list())[0]).toHaveProperty("blocked");
        expect((await downloads.load(ID)).ok).toBe(false);
    });

    test("the cloud's list says which version is on the laptop", async () => {
        const { downloads, cloudSide } = setup();
        expect((await downloads.available()).exercises[0]?.downloadedVersion).toBeNull();
        await downloads.download(ID);
        expect((await downloads.available()).exercises[0]).toMatchObject({
            packageVersion: 2,
            downloadedVersion: 1,
        });

        cloudSide.activated = false;
        expect(await downloads.available()).toEqual({
            usable: false,
            exercises: [],
            problems: [],
        });
    });
});
