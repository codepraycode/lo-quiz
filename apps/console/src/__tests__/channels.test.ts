// Real sockets against the real server, with a clock the test moves.

import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import type { AddressInfo } from "node:net";
import { join } from "node:path";
import { PROTOCOL_VERSION, playerStateSchema, tvStateSchema } from "@lo-quiz/shared";
import { io as connect, type Socket } from "socket.io-client";
import { createGame } from "../game";
import { createConsoleServer } from "../server";
import { fakeClock } from "./fake-clock";

const SESSION = "4f1c2a9e-7b3d-4c58-9a10-5e6f7a8b9c0d";
const sample = await Bun.file(join(import.meta.dir, "../../sample/sample-exercise.json")).json();
// A real file to serve as the first question's image.
const IMAGE = join(import.meta.dir, "../../sample/sample-exercise.json");
sample.questions[0].imageUrl = IMAGE;

const time = fakeClock();
const game = createGame({ clock: time.clock });
const server = createConsoleServer({
    game,
    joinUrl: () => "http://192.168.1.20:4747",
});
let url = "";
const sockets: Socket[] = [];

beforeAll(async () => {
    await new Promise<void>((resolve) => server.http.listen(0, "127.0.0.1", resolve));
    url = `http://127.0.0.1:${(server.http.address() as AddressInfo).port}`;
});
afterAll(async () => {
    for (const socket of sockets) socket.close();
    game.stop();
    await server.io.close();
});

type Screen = Record<string, never> & { screen: string };

/** A connected screen that remembers the last state it was sent. */
async function screen(namespace: "/play" | "/screen", auth: object = {}) {
    const socket = connect(`${url}${namespace}`, {
        auth: { v: PROTOCOL_VERSION, ...auth },
        reconnection: false,
        forceNew: true,
    });
    sockets.push(socket);
    const states: Screen[] = [];
    socket.on("state", (state) => states.push(state));

    const settled = async () => {
        // A round trip: anything sent before this reply has arrived.
        await socket.timeout(2000).emitWithAck("player:resume", {});
        return states.at(-1) as Screen;
    };
    await new Promise<void>((resolve) => socket.once("state", () => resolve()));

    return {
        socket,
        states,
        send: (event: string, payload?: unknown) =>
            socket.timeout(2000).emitWithAck(event, payload),
        last:
            namespace === "/play"
                ? settled
                : async () => {
                      await Bun.sleep(20);
                      return states.at(-1) as Screen;
                  },
    };
}

describe("a game over sockets", () => {
    test("two phones and the TV play a question", async () => {
        const tv = await screen("/screen");
        const ada = await screen("/play");
        expect(await ada.last()).toEqual({ screen: "waiting" } as Screen);

        game.apply(
            { type: "load_exercise", package: sample },
            { type: "open_lobby", sessionId: SESSION, settings: { groupCount: 2 } },
        );
        expect(await ada.last()).toEqual({ screen: "join" } as Screen);
        const lobby = await tv.last();
        tvStateSchema.parse(lobby);
        // This server has no cloud, so there is no game PIN to show (see join-pin.test.ts).
        expect(lobby).toMatchObject({
            screen: "lobby",
            join: { url: "http://192.168.1.20:4747", wifiName: "", pin: null, site: null },
        });

        const joined = await ada.send("player:register", {
            fullName: "Ada Obi",
            phone: "08030000001",
        });
        expect(joined).toMatchObject({ ok: true });
        const bola = await screen("/play");
        await bola.send("player:register", { fullName: "Bola Ade", phone: "08030000002" });
        expect(await tv.last()).toMatchObject({ registered: 2 });

        game.apply({ type: "start" });
        time.advance(3000);
        const open = await ada.last();
        playerStateSchema.parse(open);
        expect(open).toMatchObject({ screen: "question_open", you: { canAnswer: true } });

        // The image has a random address, not its path, and that address works.
        const { imageUrl } = open as unknown as { imageUrl: string };
        expect(imageUrl).toMatch(/^\/files\/[0-9a-f-]{36}\.json$/);
        expect((await fetch(`${url}${imageUrl}`)).status).toBe(200);
        expect(JSON.stringify(open)).not.toContain(IMAGE);
        expect(JSON.stringify(open)).not.toContain('"correct"');

        expect(await ada.send("answer:submit", { questionIndex: 0, option: 1 })).toEqual({
            ok: true,
        });
        expect(await ada.send("answer:submit", { questionIndex: 0, option: 0 })).toEqual({
            ok: false,
            code: "duplicate",
        });
        expect(await tv.last()).toMatchObject({ answered: 1, eligible: 2 });

        // The timer closes it.
        time.advance(20_250);
        const closed = await tv.last();
        tvStateSchema.parse(closed);
        expect(closed).toMatchObject({ screen: "question_closed", correct: 1 });
        expect(await ada.last()).toMatchObject({ you: { correct: true, position: 1 } });
        expect(await bola.last()).toMatchObject({ you: { answered: false, correct: false } });
    });

    test("a phone that comes back with its token is recognised", async () => {
        const first = await screen("/play");
        const joined = await first.send("player:register", {
            fullName: "Chidi Eze",
            phone: "08030000003",
        });
        first.socket.close();

        const again = await screen("/play", { sessionToken: joined.sessionToken });
        expect(await again.last()).toMatchObject({ you: { fullName: "Chidi Eze" } });

        const resumed = await screen("/play");
        expect(await resumed.send("player:resume", { sessionToken: "unknown" })).toEqual({
            ok: false,
            code: "not_eligible",
        });
    });

    test("bad messages are refused and nothing breaks", async () => {
        const phone = await screen("/play");

        expect(await phone.send("player:register", { fullName: 5 })).toEqual({
            ok: false,
            code: "invalid_payload",
        });
        expect(await phone.send("answer:submit", { questionIndex: 0, option: 0 })).toEqual({
            ok: false,
            code: "not_eligible",
        });
        // No payload and no reply wanted.
        phone.socket.emit("player:register");
        phone.socket.emit("answer:submit", null);
        expect(await phone.send("group:choose", { groupIndex: -1 })).toMatchObject({ ok: false });
    });

    test("no file can be fetched by name", async () => {
        for (const path of ["/files/sample-exercise.json", "/files/../sample/x.json", IMAGE]) {
            expect((await fetch(`${url}${path}`)).status).toBe(404);
        }
    });
});
