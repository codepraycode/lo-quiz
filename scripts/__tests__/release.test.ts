// The release scripts, run against throwaway git repositories. They never touch this one.
import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { copyFile, mkdir, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

const SCRIPTS = join(import.meta.dir, "..");
const ENV = {
    ...process.env,
    GIT_AUTHOR_NAME: "Test",
    GIT_AUTHOR_EMAIL: "test@example.com",
    GIT_COMMITTER_NAME: "Test",
    GIT_COMMITTER_EMAIL: "test@example.com",
    GIT_CONFIG_GLOBAL: "/dev/null",
    GIT_CONFIG_SYSTEM: "/dev/null",
};

const CHANGELOG = `# Changelog

## [Unreleased]

### Added

- A new thing.

## [0.1.0] - 2026-01-01

- Old thing.
`;
const VERSIONS = `export const CONSOLE_VERSIONS = {
    latest: "0.1.0",
    minimum: "0.0.0",
} as const;
`;

let folder = "";
let work = "";
let origin = "";

function run(command: string[], options: { cwd?: string; stdin?: string } = {}) {
    const result = Bun.spawnSync(command, {
        cwd: options.cwd ?? work,
        env: ENV,
        stdin: options.stdin === undefined ? undefined : new TextEncoder().encode(options.stdin),
    });
    return {
        ok: result.success,
        out: result.stdout.toString() + result.stderr.toString(),
    };
}
const git = (...args: string[]) => run(["git", ...args]);
const release = (...args: string[]) => run(["bash", "scripts/release.sh", ...args]);
const check = (...args: string[]) => run(["bash", "scripts/release-check.sh", ...args]);

async function write(path: string, text: string) {
    await mkdir(join(path, ".."), { recursive: true });
    await Bun.write(path, text);
}
async function commitAll(message: string) {
    git("add", "-A");
    expect(git("commit", "-q", "-m", message).ok).toBe(true);
}

// A repository with the files the scripts read, and a bare one standing in for GitHub.
beforeEach(async () => {
    folder = await mkdtemp(join(tmpdir(), "lo-quiz-release-"));
    origin = join(folder, "origin.git");
    work = join(folder, "work");
    await mkdir(work);
    run(["git", "init", "-q", "--bare", "-b", "main", origin], { cwd: folder });
    git("init", "-q", "-b", "main");

    await mkdir(join(work, "scripts"));
    for (const name of ["lib.sh", "release.sh", "release-check.sh", "release-notes.sh"]) {
        await copyFile(join(SCRIPTS, name), join(work, "scripts", name));
    }
    await write(join(work, "CHANGELOG.md"), CHANGELOG);
    await write(join(work, "apps/web/src/lib/console-versions.ts"), VERSIONS);
    // Stands in for the real checks, which have their own tests.
    await write(join(work, "package.json"), '{ "scripts": { "check": "true" } }\n');
    await commitAll("chore: start");
    git("remote", "add", "origin", origin);
    expect(git("push", "-q", "-u", "origin", "main").ok).toBe(true);
});
afterEach(() => rm(folder, { recursive: true, force: true }));

const remoteTags = () => run(["git", "ls-remote", "--tags", origin], { cwd: folder }).out;
const remoteBranches = () => run(["git", "ls-remote", "--heads", origin], { cwd: folder }).out;
const read = (path: string) => Bun.file(join(work, path)).text();

/** Prepares 0.2.0 and merges it into main, as the pull request would. */
async function prepareAndMerge() {
    expect(release("prepare", "0.2.0").ok).toBe(true);
    git("switch", "-q", "main");
    expect(git("merge", "-q", "--ff-only", "release/v0.2.0").ok).toBe(true);
    expect(git("push", "-q", "origin", "main").ok).toBe(true);
}

describe("release.sh prepare", () => {
    test("moves the unreleased notes under the version and sets the latest version", async () => {
        const result = release("prepare", "0.2.0");
        expect(result.ok).toBe(true);
        expect(result.out).toContain("release/v0.2.0");

        const today = new Date().toISOString().slice(0, 10);
        expect(await read("CHANGELOG.md")).toContain(
            `## [Unreleased]\n\n## [0.2.0] - ${today}\n\n### Added\n\n- A new thing.\n\n## [0.1.0]`,
        );
        expect(await read("apps/web/src/lib/console-versions.ts")).toContain('latest: "0.2.0"');
        expect(await read("apps/web/src/lib/console-versions.ts")).toContain('minimum: "0.0.0"');
        expect(git("log", "-1", "--format=%s").out.trim()).toBe("chore(release): v0.2.0");
        expect(git("branch", "--show-current").out.trim()).toBe("release/v0.2.0");
    });

    test("pushes nothing: not the branch, not main, not a tag", async () => {
        const mainBefore = remoteBranches();
        release("prepare", "0.2.0");
        expect(remoteBranches()).toBe(mainBefore);
        expect(remoteBranches()).not.toContain("release/");
        expect(remoteTags()).toBe("");
    });

    test.each(["0.1.0", "0.0.9", "0.10", "v0.2.0", "0.2.0-rc.1", ""])(
        "refuses the version '%s'",
        (version) => {
            expect(release("prepare", version).ok).toBe(false);
            expect(git("branch", "--show-current").out.trim()).toBe("main");
        },
    );

    test("knows that 0.10.0 is newer than 0.9.0", async () => {
        await write(
            join(work, "apps/web/src/lib/console-versions.ts"),
            VERSIONS.replace("0.1.0", "0.9.0"),
        );
        await commitAll("chore: latest is 0.9.0");
        git("push", "-q", "origin", "main");
        expect(release("prepare", "0.10.0").ok).toBe(true);
    });

    test("refuses with nothing to release", async () => {
        await write(
            join(work, "CHANGELOG.md"),
            CHANGELOG.replace("### Added\n\n- A new thing.\n\n", ""),
        );
        await commitAll("chore: empty");
        git("push", "-q", "origin", "main");
        const result = release("prepare", "0.2.0");
        expect(result.ok).toBe(false);
        expect(result.out).toContain("no notes");
    });

    test("refuses with uncommitted changes", async () => {
        await write(join(work, "notes.txt"), "scribble");
        const result = release("prepare", "0.2.0");
        expect(result.ok).toBe(false);
        expect(result.out).toContain("uncommitted");
    });

    test("refuses when not on main, or behind it", async () => {
        git("switch", "-q", "-c", "other");
        expect(release("prepare", "0.2.0").out).toContain("main branch");

        git("switch", "-q", "main");
        await write(join(work, "more.txt"), "more");
        await commitAll("chore: local only");
        expect(release("prepare", "0.2.0").out).toContain("origin/main");
    });

    test("refuses a version that already has a tag", async () => {
        git("tag", "v0.2.0");
        expect(release("prepare", "0.2.0").out).toContain("already exists");
    });

    test("stops, and commits nothing, when the checks fail", async () => {
        await write(join(work, "package.json"), '{ "scripts": { "check": "false" } }\n');
        await commitAll("chore: failing checks");
        git("push", "-q", "origin", "main");
        const before = git("rev-parse", "main").out;
        expect(release("prepare", "0.2.0").ok).toBe(false);
        expect(git("rev-parse", "main").out).toBe(before);
    });
});

describe("release.sh tag", () => {
    test("tags main and pushes only the tag, once confirmed", async () => {
        await prepareAndMerge();
        const mainOnGitHub = run(["git", "rev-parse", "main"], { cwd: origin }).out;

        const result = release("tag", "0.2.0", "");
        expect(result.ok).toBe(false);
        expect(remoteTags()).toBe("");

        const typed = run(["bash", "scripts/release.sh", "tag", "0.2.0"], { stdin: "v0.2.0\n" });
        expect(typed.ok).toBe(true);
        expect(typed.out).toContain("- A new thing.");
        expect(remoteTags()).toContain("refs/tags/v0.2.0");
        expect(run(["git", "rev-parse", "main"], { cwd: origin }).out).toBe(mainOnGitHub);
    });

    test("goes ahead without typing with --yes, and refuses a wrong answer", async () => {
        await prepareAndMerge();
        const wrong = run(["bash", "scripts/release.sh", "tag", "0.2.0"], { stdin: "yes\n" });
        expect(wrong.ok).toBe(false);
        expect(remoteTags()).toBe("");

        expect(release("tag", "0.2.0", "--yes").ok).toBe(true);
        expect(remoteTags()).toContain("refs/tags/v0.2.0");
    });

    test("refuses a version whose release commit isn't on main", async () => {
        expect(release("tag", "0.2.0", "--yes").out).toContain("no notes");
        expect(remoteTags()).toBe("");
    });

    test("refuses a tag that is already on GitHub, even if it is not here", async () => {
        await prepareAndMerge();
        expect(release("tag", "0.2.0", "--yes").ok).toBe(true);
        git("tag", "-d", "v0.2.0");
        expect(release("tag", "0.2.0", "--yes").out).toContain("already exists");
    });
});

describe("release-check.sh", () => {
    test("wants the changelog section and the latest version to match", async () => {
        expect(check("0.1.0").ok).toBe(true);
        expect(check("0.2.0").out).toContain("no notes");

        await write(
            join(work, "CHANGELOG.md"),
            `${CHANGELOG}\n## [0.3.0] - 2026-02-02\n\n- Newer.\n`,
        );
        const result = check("0.3.0");
        expect(result.ok).toBe(false);
        expect(result.out).toContain("Set it to 0.3.0");
    });

    test("never lets laptops be told to update to a pre-release", async () => {
        await write(
            join(work, "CHANGELOG.md"),
            `${CHANGELOG}\n## [0.1.0-rc.1] - 2026-02-02\n\n- Candidate.\n`,
        );
        expect(check("0.1.0-rc.1").ok).toBe(true);
        await write(
            join(work, "apps/web/src/lib/console-versions.ts"),
            VERSIONS.replace('"0.1.0"', '"0.1.0-rc.1"'),
        );
        expect(check("0.1.0-rc.1").out).toContain("pre-release");
    });

    test("with --tagged, wants the commit to be on main", async () => {
        git("fetch", "-q", "origin");
        expect(check("0.1.0", "--tagged").ok).toBe(true);

        git("switch", "-q", "-c", "side");
        await write(join(work, "side.txt"), "side");
        await commitAll("chore: only on a side branch");
        const result = check("0.1.0", "--tagged");
        expect(result.ok).toBe(false);
        expect(result.out).toContain("isn't on main");
    });

    test("refuses what isn't a version", () => {
        expect(check("banana").ok).toBe(false);
        expect(check("").ok).toBe(false);
        expect(check("0.1.0", "--nonsense").out).toContain("Unknown option");
    });
});
