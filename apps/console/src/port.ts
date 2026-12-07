// Picks the port the console listens on (spec §5.2).
//
// If another program has the port, use the next free one. If the port is held by another
// copy of Lo! Quiz, never start a second one: both would write the same saved game.

import { createServer } from "node:http";
import { HEALTH_RESPONSE } from "@lo-quiz/shared";

/** How many ports after the wanted one are tried. */
export const PORT_TRIES = 10;

export type Probes = {
    isFree: (port: number) => Promise<boolean>;
    /** Whether a Lo! Quiz console is answering on this port. */
    isLoQuiz: (port: number) => Promise<boolean>;
};

export type PortChoice =
    | { ok: true; port: number }
    | { ok: false; reason: "lo_quiz_running" | "none_free" };

export const thisComputer: Probes = {
    isFree: (port) =>
        new Promise((resolve) => {
            const probe = createServer();
            probe.once("error", () => resolve(false));
            // The console listens on every address, so that is what is checked.
            probe.listen(port, "0.0.0.0", () => probe.close(() => resolve(true)));
        }),
    async isLoQuiz(port) {
        try {
            const response = await fetch(`http://127.0.0.1:${port}/health`, {
                signal: AbortSignal.timeout(1500),
            });
            const body: unknown = await response.json();
            return JSON.stringify(body) === JSON.stringify(HEALTH_RESPONSE);
        } catch {
            return false;
        }
    },
};

export async function choosePort(
    wanted: number,
    probes: Probes = thisComputer,
): Promise<PortChoice> {
    const last = Math.min(wanted + PORT_TRIES, 65535);
    for (let port = wanted; port <= last; port++) {
        if (await probes.isFree(port)) return { ok: true, port };
        // Another copy may already be on a later port, after an earlier fallback.
        if (await probes.isLoQuiz(port)) return { ok: false, reason: "lo_quiz_running" };
    }
    return { ok: false, reason: "none_free" };
}
