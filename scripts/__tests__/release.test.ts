import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { mkdir, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

const changelog = `# Changelog

## [Unreleased]

### Added

- New thing.

## [0.1.0] - 2027-01-01

- First thing.
`;
const versions = `export const CONSOLE_VERSIONS = {
    latest: "0.1.0",
    minimum: "0.0.0",
} as const;
`;
const VERSIONS = "apps/web/src/lib/console-versions.ts";

// A throwaway repository with its own "GitHub", untouched by this computer's Git settings.
const env = {
    ...process.env,
    GIT_CONFIG_GLOBAL: "/dev/null",
    GIT_CONFIG_NOSYSTEM: "1",
    GIT_AUTHOR_NAME: "Test",
    GIT_AUTHOR_EMAIL: "test@localhost",
    GIT_COMMITTER_NAME: "Test",
    GIT_COMMITTER_EMAIL: "test@localhost",
};
let work = "";
let repo = "";
let remote = "";

function git(dir: string, ...args: string[]) {
    const result = Bun.spawnSync(["git", "-C", dir, ...args], { env });
    if (!result.success) throw new Error(result.stderr.toString());
    return result.stdout.toString().trim();
}
const read = (path: string) => Bun.file(join(repo, path)).text();
const write = (path: string, text: string) => Bun.write(join(repo, path), text);
const checks = (command: string) =>
    write("package.json", JSON.stringify({ scripts: { check: command } }));

beforeEach(async () => {
    work = await mkdtemp(join(tmpdir(), "lo-quiz-release-"));
    repo = join(work, "repo");
    remote = join(work, "remote.git");
    await mkdir(join(repo, "apps/web/src/lib"), { recursive: true });
    await write("CHANGELOG.md", changelog);
    await write(VERSIONS, versions);
    await checks("true");
    git(work, "init", "--quiet", "--bare", "--initial-branch=main", remote);
    git(repo, "init", "--quiet", "--initial-branch=main");
    git(repo, "add", "--all");
    git(repo, "commit", "--quiet", "-m", "start");
    git(repo, "remote", "add", "origin", remote);
    git(repo, "push", "--quiet", "origin", "main");
});
afterEach(() => rm(work, { recursive: true, force: true }));

/** Runs the script, typing one line for each answer. */
function release(version: string, ...answers: string[]) {
    const script = join(import.meta.dir, "../release.sh");
    const result = Bun.spawnSync(["bash", script, ...(version ? [version] : [])], {
        env: { ...env, RELEASE_DIR: repo },
        stdin: Buffer.from(answers.map((answer) => `${answer}\n`).join("")),
    });
    return result.success;
}

describe("release.sh", () => {
    test("on yes, writes the version, tags and pushes", async () => {
        expect(release("0.2.0", "y")).toBe(true);
        expect(await read("CHANGELOG.md")).toMatch(
            /## \[Unreleased\]\n\n## \[0\.2\.0\] - \d{4}-\d{2}-\d{2}\n\n### Added\n\n- New thing\./,
        );
        expect(await read(VERSIONS)).toBe(versions.replace('latest: "0.1.0"', 'latest: "0.2.0"'));
        expect(git(remote, "rev-parse", "v0.2.0")).toBe(git(repo, "rev-parse", "HEAD"));
        expect(git(remote, "rev-parse", "main")).toBe(git(repo, "rev-parse", "HEAD"));
    });

    test("suggests the next version", () => {
        expect(release("", "", "y")).toBe(true);
        expect(git(remote, "tag")).toBe("v0.1.1");
    });

    test("commits waiting work first, if allowed", () => {
        Bun.spawnSync(["touch", join(repo, "new-file")]);
        expect(release("0.2.0", "y", "feat: a new file", "y")).toBe(true);
        expect(git(remote, "log", "--format=%s", "-2", "v0.2.0")).toBe(
            "chore(release): v0.2.0\nfeat: a new file",
        );
        expect(git(remote, "ls-tree", "--name-only", "v0.2.0")).toContain("new-file");
    });

    test("leaves waiting work alone, if not allowed", () => {
        Bun.spawnSync(["touch", join(repo, "new-file")]);
        expect(release("0.2.0", "n")).toBe(false);
        expect(git(repo, "status", "--porcelain")).toBe("?? new-file");
        expect(git(remote, "tag")).toBe("");
    });

    test("publishes nothing without a yes", async () => {
        expect(release("0.2.0", "")).toBe(false);
        expect(await read("CHANGELOG.md")).toBe(changelog);
        expect(git(remote, "tag")).toBe("");
    });

    test("publishes nothing when the checks fail", async () => {
        await checks("false");
        git(repo, "commit", "--quiet", "--all", "-m", "break the checks");
        expect(release("0.2.0", "y")).toBe(false);
        expect(git(remote, "tag")).toBe("");
    });

    test.each(["0.1.0", "0.0.9", "v0.2.0", "0.2"])("refuses %s", (version) => {
        expect(release(version, "y")).toBe(false);
        expect(git(remote, "tag")).toBe("");
    });

    test("refuses any branch but main", () => {
        git(repo, "switch", "--quiet", "-c", "other");
        expect(release("0.2.0", "y")).toBe(false);
        expect(git(remote, "tag")).toBe("");
    });
});
