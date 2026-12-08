import { describe, expect, test } from "bun:test";
import { createTunnel } from "../tunnel";

const URL = "https://quiet-river-hall.trycloudflare.com";

function fake() {
    let write: (text: string) => void = () => {};
    let exit: () => void = () => {};
    const world = { killed: false, command: [] as string[] };
    const spawn = (command: string[]) => {
        world.command = command;
        let controller: ReadableStreamDefaultController<Uint8Array>;
        const stderr = new ReadableStream<Uint8Array>({
            start: (c) => {
                controller = c;
            },
        });
        write = (text) => controller.enqueue(new TextEncoder().encode(text));
        const exited = new Promise<void>((resolve) => {
            exit = resolve;
        });
        const kill = () => {
            world.killed = true;
            exit();
        };
        return { stderr, exited, kill };
    };
    return { world, spawn, write: (text: string) => write(text), exit: () => exit() };
}

describe("the tunnel", () => {
    test("gives the address once it is connected, and stop ends it", async () => {
        const { world, spawn, write } = fake();
        const tunnel = createTunnel({ command: "cloudflared", port: 4747, spawn });
        const started = tunnel.start();
        write(`INF |  ${URL}  |\n`);
        await Bun.sleep(5);
        expect(tunnel.url()).toBeNull();
        write("INF Registered tunnel connection\n");

        expect(await started).toBeNull();
        expect(tunnel.url()).toBe(URL);
        expect(world.command.at(-1)).toBe("http://localhost:4747");
        tunnel.stop();
        expect(world.killed).toBe(true);
        expect(tunnel.url()).toBeNull();
    });

    test("forgets the address if cloudflared stops by itself", async () => {
        const { spawn, write, exit } = fake();
        const tunnel = createTunnel({ command: "cloudflared", port: 4747, spawn });
        const started = tunnel.start();
        write(`${URL}\nRegistered tunnel connection\n`);
        await started;
        exit();
        await Bun.sleep(5);
        expect(tunnel.url()).toBeNull();
    });

    test("gives up, and kills it, if it never connects", async () => {
        const { world, spawn, write } = fake();
        const tunnel = createTunnel({ command: "x", port: 1, spawn, timeoutMs: 20 });
        const started = tunnel.start();
        write("ERR failed to request https://api.trycloudflare.com/tunnel\n");
        expect(await started).toContain("Check the internet");
        expect(world.killed).toBe(true);
    });

    test("says so when there is no cloudflared", async () => {
        const tunnel = createTunnel({ command: null, port: 1 });
        expect(await tunnel.start()).toContain("no online joining");
    });
});
