import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

const changelog = `# Changelog

## [Unreleased]

## [0.2.0] - 2027-02-01

### Added

- Second thing.

## [0.1.0] - 2027-01-01

- First thing.
`;
let work = "";
let file = "";

beforeAll(async () => {
    work = await mkdtemp(join(tmpdir(), "lo-quiz-notes-"));
    file = join(work, "CHANGELOG.md");
    await Bun.write(file, changelog);
});
afterAll(() => rm(work, { recursive: true, force: true }));

function notes(version: string) {
    const script = join(import.meta.dir, "../release-notes.sh");
    const result = Bun.spawnSync(["bash", script, version, file]);
    return { ok: result.success, text: result.stdout.toString().trim() };
}

describe("release-notes.sh", () => {
    test("prints only the asked version", () => {
        expect(notes("0.2.0")).toEqual({ ok: true, text: "### Added\n\n- Second thing." });
        expect(notes("0.1.0").text).toBe("- First thing.");
    });

    test.each(["0.3.0", "Unreleased", "0.2"])("fails when %s has no notes", (version) => {
        expect(notes(version).ok).toBe(false);
    });
});
