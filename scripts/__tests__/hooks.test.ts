// Runs the real git hooks against a throwaway repository.
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { cp, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

const root = join(import.meta.dir, "../..");
const trailer = "Co-Authored-By: Claude <noreply@anthropic.com>";
let work = "";
let repo = "";

function git(...args: string[]) {
    const result = Bun.spawnSync(["git", ...args], {
        cwd: repo,
        // Keeps the test away from your own git settings.
        env: {
            PATH: process.env.PATH ?? "",
            GIT_CONFIG_GLOBAL: "/dev/null",
            GIT_CONFIG_NOSYSTEM: "1",
            GIT_AUTHOR_NAME: "Test",
            GIT_AUTHOR_EMAIL: "test@example.com",
            GIT_COMMITTER_NAME: "Test",
            GIT_COMMITTER_EMAIL: "test@example.com",
        },
    });
    return { ok: result.success, output: result.stderr.toString() };
}

const commit = (message: string, ...flags: string[]) =>
    git("commit", "--allow-empty", "-m", message, ...flags);

beforeAll(async () => {
    work = await mkdtemp(join(tmpdir(), "lo-quiz-hooks-"));
    repo = join(work, "repo");
    await cp(join(root, ".githooks"), join(repo, ".githooks"), { recursive: true });
    await cp(join(root, "scripts/attribution.sh"), join(repo, "scripts/attribution.sh"));
    git("init", "-b", "main");
    git("init", "--bare", "../remote.git");
    git("remote", "add", "origin", "../remote.git");
    git("config", "core.hooksPath", ".githooks");
});
afterAll(() => rm(work, { recursive: true, force: true }));

describe("git hooks", () => {
    test("allow human co-authors and ordinary mentions", () => {
        const message = "docs: explain CLAUDE.md\n\nCo-Authored-By: Aisha <aisha@example.com>";
        expect(commit(message).ok).toBe(true);
        expect(git("push", "origin", "main").ok).toBe(true);
    });

    test.each([
        trailer,
        "co-authored-by: GitHub Copilot <x@github.com>",
        "Generated with [Claude Code](https://claude.com)",
        "Claude-Session: https://claude.ai/code/abc",
    ])("commit-msg rejects %s", (line) => {
        const result = commit(`feat: thing\n\n${line}`);
        expect(result.ok).toBe(false);
        expect(result.output).toContain("Commit rejected");
    });

    test("pre-push reminds about the changelog without blocking", async () => {
        commit("feat: no changelog entry");
        const reminded = git("push", "origin", "main");
        expect(reminded.ok).toBe(true);
        expect(reminded.output).toContain("CHANGELOG.md did not change");

        await Bun.write(join(repo, "CHANGELOG.md"), "- a fix\n");
        git("add", "CHANGELOG.md");
        commit("fix: with a changelog entry");
        const quiet = git("push", "origin", "main");
        expect(quiet.ok).toBe(true);
        expect(quiet.output).not.toContain("Reminder");
    });

    test("pre-push stops a commit that skipped commit-msg", () => {
        expect(commit(`feat: sneaky\n\n${trailer}`, "--no-verify").ok).toBe(true);
        expect(commit("feat: clean commit on top").ok).toBe(true);
        const result = git("push", "origin", "main");
        expect(result.ok).toBe(false);
        expect(result.output).toContain("feat: sneaky");
    });
});
