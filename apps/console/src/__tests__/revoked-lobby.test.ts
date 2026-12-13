import { afterAll, beforeAll, expect, test } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PROTOCOL_VERSION } from "@lo-quiz/shared";
import { io as connect, type Socket } from "socket.io-client";
import type { Cloud } from "../cloud";
import { createGame } from "../game";
import { createConsoleServer } from "../server";
import { memorySettings } from "../store";

const game = createGame();
let revoked = true;
// Only what a lobby asks of the cloud.
let quits = 0;
const cloud = { status: async () => ({ revoked }), deviceId: () => null } as unknown as Cloud;
let server: ReturnType<typeof createConsoleServer>;
let folder = "";
let socket: Socket;

beforeAll(async () => {
    folder = await mkdtemp(join(tmpdir(), "loquiz-revoked-"));
    const sample = Bun.file(join(import.meta.dir, "../../sample/sample-exercise.json"));
    await Bun.write(join(folder, "sunday.json"), await sample.text());
    server = createConsoleServer({
        game,
        settings: memorySettings(),
        exercisesDir: folder,
        cloud,
        quit: () => {
            quits++;
        },
    });
    await new Promise<void>((resolve) => server.http.listen(0, "127.0.0.1", resolve));
    const { port } = server.http.address() as AddressInfo;
    socket = connect(`http://127.0.0.1:${port}/host`, {
        auth: { v: PROTOCOL_VERSION },
        reconnection: false,
        forceNew: true,
    });
    await new Promise<void>((resolve) => {
        socket.on("connect", () => resolve());
    });
});
afterAll(async () => {
    socket.close();
    game.stop();
    await server.io.close();
    await rm(folder, { recursive: true, force: true });
});

const send = (event: string, payload: object) => socket.timeout(5000).emitWithAck(event, payload);

test("quit stops the program only from the laptop, between games", async () => {
    await send("host:setPin", { pin: "1357" });
    const other = connect(`http://127.0.0.1:${(server.http.address() as AddressInfo).port}/host`, {
        auth: { v: PROTOCOL_VERSION, pin: "1357" },
        extraHeaders: { "x-forwarded-for": "192.168.1.50" },
        reconnection: false,
        forceNew: true,
    });
    await new Promise<void>((resolve) => other.on("connect", () => resolve()));
    expect(await other.timeout(5000).emitWithAck("host:quit", {})).toEqual({
        ok: false,
        code: "laptop_only",
    });
    other.close();
    expect(quits).toBe(0);

    expect(await send("host:quit", {})).toEqual({ ok: true });
    expect(quits).toBe(1);
});

test("a revoked laptop opens no game, even from an exercise file", async () => {
    const open = () => send("host:openLobby", { file: "sunday.json", settings: {} });

    expect(await open()).toEqual({ ok: false, code: "device_revoked" });
    expect(game.state().phase).toBe("idle");

    revoked = false;
    expect(await open()).toEqual({ ok: true });
});

test("quit is refused once a lobby is open", async () => {
    expect(await send("host:quit", {})).toEqual({ ok: false, code: "wrong_state" });
    expect(quits).toBe(1);
});
