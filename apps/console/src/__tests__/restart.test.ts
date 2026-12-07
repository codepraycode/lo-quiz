// The real program, killed without warning and started again.

import { afterAll, describe, expect, test } from "bun:test";
import { mkdir, mkdtemp, rm } from "node:fs/promises";
import { type AddressInfo, createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PROTOCOL_VERSION } from "@lo-quiz/shared";
import { io as connect, type Socket } from "socket.io-client";

const folder = await mkdtemp(join(tmpdir(), "loquiz-restart-"));
await mkdir(join(folder, "exercises"));
await Bun.write(
    join(folder, "exercises/sunday.json"),
    await Bun.file(join(import.meta.dir, "../../sample/sample-exercise.json")).text(),
);

const port = await new Promise<number>((resolve) => {
    const probe = createServer().listen(0, "127.0.0.1", () => {
        const { port } = probe.address() as AddressInfo;
        probe.close(() => resolve(port));
    });
});

const processes: ReturnType<typeof Bun.spawn>[] = [];
const sockets: Socket[] = [];

afterAll(async () => {
    for (const socket of sockets) socket.close();
    for (const child of processes) child.kill("SIGKILL");
    await rm(folder, { recursive: true, force: true });
});

async function startConsole() {
    const child = Bun.spawn([process.execPath, join(import.meta.dir, "../main.ts")], {
        env: { ...process.env, LOQUIZ_DATA_DIR: folder, LOQUIZ_PORT: String(port) },
        stdout: "pipe",
        stderr: "inherit",
    });
    processes.push(child);
    // The first line is printed once it is listening and restored.
    await child.stdout.getReader().read();
    return child;
}

function client(namespace: string, auth: object = {}) {
    const socket = connect(`http://localhost:${port}${namespace}`, {
        auth: { v: PROTOCOL_VERSION, ...auth },
        reconnection: false,
        forceNew: true,
    });
    sockets.push(socket);
    const state = new Promise<Record<string, unknown>>((resolve) => socket.once("state", resolve));
    const send = (event: string, payload: object = {}) =>
        socket.timeout(5000).emitWithAck(event, payload);
    return { socket, state, send };
}

describe("restarting the console", () => {
    test("the game, the PIN and the phone's place survive", async () => {
        const first = await startConsole();
        const host = client("/host");
        expect(await host.send("host:setPin", { pin: "2468" })).toEqual({ ok: true });
        await host.send("host:openLobby", { file: "sunday.json", settings: {} });
        const phone = client("/play");
        const joined = await phone.send("player:register", {
            fullName: "Ada Obi",
            phone: "08030000001",
        });

        first.kill("SIGKILL");
        await first.exited;
        await startConsole();

        expect(await client("/host", { pin: "2468" }).state).toMatchObject({
            screen: "lobby",
            paused: true,
            registered: 1,
        });
        const back = client("/play", { sessionToken: joined.sessionToken });
        expect(await back.state).toMatchObject({ screen: "paused", you: { fullName: "Ada Obi" } });
    }, 20_000);
});
