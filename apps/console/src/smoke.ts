// Checks a built console (a release download) the way a host would meet it: the screens are
// served from inside the program, and a whole game can be played with simulated phones.
// Run it with `bun run smoke-release`, which unpacks a release and starts it first.

import { APPEAR_LIMIT_MS, describe, runLoadTest } from "./load-test";

const WAIT_MS = 30_000;
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** What is wrong with the screens the program serves. Empty means fine. */
export async function checkScreens(url: string): Promise<string[]> {
    const problems: string[] = [];

    for (const path of ["/", "/tv", "/host"]) {
        const response = await fetch(`${url}${path}`).catch(() => null);
        const type = response?.headers.get("content-type") ?? "";
        if (!response?.ok || !type.includes("text/html")) {
            problems.push(`${path} didn't give a web page (${response?.status ?? "no answer"}).`);
            continue;
        }
        // The page has to find its program too, or the screen stays blank.
        const page = await response.text();
        const script = page.match(/<script[^>]+src="([^"]+\.js)"/)?.[1];
        if (!script) {
            problems.push(`${path} doesn't load any script.`);
            continue;
        }
        const code = await fetch(new URL(script, `${url}${path}`)).catch(() => null);
        const body = code?.ok ? await code.text() : "";
        if (!code?.ok || body.length < 1000) {
            problems.push(`${path} points at ${script}, which the program doesn't serve.`);
        }
    }

    // Images are only served by a link the console made up: a guessed name must not work.
    const guessed = await fetch(`${url}/files/sample-exercise.json`).catch(() => null);
    if (guessed?.status !== 404) {
        problems.push("A file in the exercises folder can be fetched by its name.");
    }
    return problems;
}

async function waitForConsole(url: string) {
    const started = Date.now();
    for (;;) {
        const up = await fetch(`${url}/health`)
            .then((response) => response.json())
            .then((body) => (body as { app?: string }).app === "lo-quiz")
            .catch(() => false);
        if (up) return;
        if (Date.now() - started > WAIT_MS) {
            throw new Error(`No Lo! Quiz console answered at ${url} within 30 seconds.`);
        }
        await sleep(250);
    }
}

if (import.meta.main) {
    const [phones = "50"] = process.argv.slice(2);
    const url = process.env.LOQUIZ_URL ?? "http://localhost:4798";
    const count = Number(phones);
    if (!Number.isInteger(count) || count < 1 || count > 1000) {
        console.error("Say how many phones, from 1 to 1000.");
        process.exit(2);
    }

    try {
        await waitForConsole(url);
        console.log("The program is running. Checking the screens it serves…");
        const problems = await checkScreens(url);
        if (problems.length === 0) console.log("Screens: / (player), /tv and /host are served");

        console.log(`Playing a game with ${count} simulated phones…`);
        const report = await runLoadTest({ url, phones: count, file: "sample-exercise.json" });
        for (const line of describe(report)) console.log(line);
        problems.push(...report.problems);

        if (problems.length > 0) {
            console.error("\nFAILED");
            for (const problem of problems) console.error(`- ${problem}`);
            process.exit(1);
        }
        console.log(
            `\nPASSED: screens served, and a full game played within ${APPEAR_LIMIT_MS} ms.`,
        );
    } catch (error) {
        console.error(`\nFAILED: ${error instanceof Error ? error.message : error}`);
        process.exit(1);
    }
}
