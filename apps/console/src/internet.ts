// How well the laptop reaches the cloud, for the bars on the host dashboard (spec §4.2).
// Never asked while a question is coming or open: the last answer is given instead.

import { type SignalLevel, signalLevel } from "@lo-quiz/shared";

const TIMEOUT_MS = 4000;
/** Several dashboards share one answer. */
const FRESH_MS = 10_000;

type Options = {
    cloudUrl: string;
    /** False while the game must not be disturbed. */
    allowed: () => boolean;
    now?: () => number;
    reach?: (url: string) => Promise<unknown>;
};

const head = (url: string) =>
    // A small static file, sent nothing about this laptop.
    fetch(url, { method: "HEAD", signal: AbortSignal.timeout(TIMEOUT_MS) });

export function createInternetSignal({ cloudUrl, allowed, now = Date.now, reach = head }: Options) {
    let last: { level: SignalLevel; at: number } | null = null;

    /** null until it has been asked once. */
    return async (): Promise<SignalLevel | null> => {
        if (!allowed() || (last && now() - last.at < FRESH_MS)) return last?.level ?? null;
        const started = now();
        let took: number | null = null;
        try {
            await reach(new URL("/icon.svg", cloudUrl).href);
            took = now() - started;
        } catch {
            // No answer: no bars.
        }
        last = { level: signalLevel(took, "internet"), at: now() };
        return last.level;
    };
}
export type InternetSignal = ReturnType<typeof createInternetSignal>;
