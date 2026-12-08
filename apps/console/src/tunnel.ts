// Online joining (spec §4.5): a Cloudflare quick tunnel gives the laptop a public https address
// for as long as `cloudflared`, shipped beside the console, keeps running. The laptop only
// connects out: no port is opened and no router setting changed.

import { existsSync } from "node:fs";
import { dirname, join } from "node:path";

const START_MS = 30_000;
// cloudflared prints the address first, and says when it can be reached.
const ADDRESS = /https:\/\/(?!api\.)[a-z0-9-]+\.trycloudflare\.com/;
const CONNECTED = "Registered tunnel connection";

type Child = {
    stderr: ReadableStream<Uint8Array>;
    exited: Promise<unknown>;
    kill: () => void;
};

/** The copy shipped beside the console, else one installed on this computer. */
export function findCloudflared(): string | null {
    const name = process.platform === "win32" ? "cloudflared.exe" : "cloudflared";
    const beside = join(dirname(process.execPath), name);
    return existsSync(beside) ? beside : Bun.which("cloudflared");
}

const spawnChild = (command: string[]): Child =>
    Bun.spawn(command, { stdin: "ignore", stdout: "ignore", stderr: "pipe" });

type Options = {
    command: string | null;
    port: number;
    spawn?: (command: string[]) => Child;
    timeoutMs?: number;
};

export function createTunnel({ command, port, spawn = spawnChild, timeoutMs = START_MS }: Options) {
    let child: Child | null = null;
    let url: string | null = null;
    let starting: Promise<string | null> | null = null;

    function stop() {
        child?.kill();
        child = null;
        url = null;
    }

    /** Resolves with null once the address works, or with why it doesn't. */
    function open(program: string): Promise<string | null> {
        const mine = spawn([
            program,
            "tunnel",
            "--no-autoupdate",
            "--url",
            `http://localhost:${port}`,
        ]);
        child = mine;
        return new Promise((resolve) => {
            const fail = () => {
                if (child === mine) stop();
                resolve("Couldn't turn on online joining. Check the internet and try again.");
            };
            const timer = setTimeout(fail, timeoutMs);

            // Read to the end, or a full pipe would stall cloudflared.
            (async () => {
                let seen = "";
                let found: string | undefined;
                for await (const chunk of mine.stderr) {
                    if (url || child !== mine) continue;
                    seen = (seen + new TextDecoder().decode(chunk)).slice(-8000);
                    found ??= ADDRESS.exec(seen)?.[0];
                    if (found && seen.includes(CONNECTED)) {
                        url = found;
                        clearTimeout(timer);
                        resolve(null);
                    }
                }
            })().catch(() => {});

            mine.exited.then(() => {
                clearTimeout(timer);
                fail();
            });
        });
    }

    return {
        /** The public address, or null while off. */
        url: () => url,
        stop,
        start(): Promise<string | null> {
            if (url) return Promise.resolve(null);
            if (!command) {
                return Promise.resolve("This copy of Lo! Quiz has no online joining.");
            }
            starting ??= open(command).finally(() => {
                starting = null;
            });
            return starting;
        },
    };
}
export type Tunnel = ReturnType<typeof createTunnel>;
