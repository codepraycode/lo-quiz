// CI: checks the PR title, PR description and every commit message in the PR.
import { findAttribution } from "./attribution";

const { BASE_SHA, HEAD_SHA, PR_TITLE = "", PR_BODY = "" } = process.env;
if (!BASE_SHA || !HEAD_SHA) throw new Error("BASE_SHA and HEAD_SHA are required");

const git = Bun.spawnSync(["git", "log", "--format=%B", `${BASE_SHA}..${HEAD_SHA}`]);
if (!git.success) throw new Error(git.stderr.toString());

const found = findAttribution([PR_TITLE, PR_BODY, git.stdout.toString()].join("\n"));
if (found.length > 0) {
    console.error("AI attribution found. Reword the commit or edit the PR description:");
    for (const line of found) console.error(`  ${line.trim()}`);
    process.exit(1);
}
console.log("No AI attribution found.");
