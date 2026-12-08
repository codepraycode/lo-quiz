// Online joining (spec §4.5): the host starts ngrok and gives its address, which the heartbeat
// passes to the cloud for students outside the room. Set only between games.

import type { Settings } from "./store";

const TIMEOUT_MS = 8000;

/** Whether this address leads to a Lo! Quiz console. */
async function reachesLoQuiz(origin: string): Promise<boolean> {
    const reply = await fetch(`${origin}/health`, {
        // Without this, ngrok's free plan answers with its warning page.
        headers: { "ngrok-skip-browser-warning": "1" },
        signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const body = (await reply.json()) as { app?: unknown };
    return body.app === "lo-quiz";
}

/** Saves the address, or forgets it when empty. Returns why not, or null. */
export async function setOnlineUrl(
    settings: Settings,
    typed: string,
    reaches = reachesLoQuiz,
): Promise<string | null> {
    if (!typed) {
        settings.set("onlineUrl", "");
        return null;
    }
    // The link opens the host dashboard to the internet too, so a short PIN isn't enough.
    if (settings.get("hostPinStrong") !== "yes") {
        return "Set a new host PIN of 6 digits first.";
    }
    const url = URL.canParse(typed) ? new URL(typed) : null;
    if (url?.protocol !== "https:") return "Paste the whole address, starting with https://";
    if (!(await reaches(url.origin).catch(() => false))) {
        return "That address doesn't reach this laptop. Check ngrok is running.";
    }
    settings.set("onlineUrl", url.origin);
    return null;
}
