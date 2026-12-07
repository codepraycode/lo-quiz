import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { hostStateSchema, PROTOCOL_VERSION } from "@lo-quiz/shared";
import { io as connect, type Socket } from "socket.io-client";
import { createGame } from "../game";
import { createConsoleServer } from "../server";
import { memorySettings } from "../store";
import { fakeClock } from "./fake-clock";

const WARNINGS = ["Only 0.5 GB of disk space is free."];
const time = fakeClock();
const game = createGame({ clock: time.clock });
const settings = memorySettings();
const sockets: Socket[] = [];
let server: ReturnType<typeof createConsoleServer>;
let folder = "";
let url = "";

beforeAll(async () => {
    folder = await mkdtemp(join(tmpdir(), "loquiz-host-"));
    const sample = Bun.file(join(import.meta.dir, "../../sample/sample-exercise.json"));
    await Bun.write(join(folder, "sunday.json"), await sample.text());
    server = createConsoleServer({
        game,
        settings,
        exercisesDir: folder,
        preflight: () => WARNINGS,
    });
    await new Promise<void>((resolve) => server.http.listen(0, "127.0.0.1", resolve));
    url = `http://127.0.0.1:${(server.http.address() as AddressInfo).port}`;
});
afterAll(async () => {
    for (const socket of sockets) socket.close();
    game.stop();
    await server.io.close();
    await rm(folder, { recursive: true, force: true });
});

/** `from` pretends to be another device, as it would look through a relay. */
async function dashboard({ pin, from }: { pin?: string; from?: string } = {}) {
    const socket = connect(`${url}/host`, {
        auth: { v: PROTOCOL_VERSION, ...(pin === undefined ? {} : { pin }) },
        extraHeaders: from ? { "x-forwarded-for": from } : {},
        reconnection: false,
        forceNew: true,
    });
    sockets.push(socket);
    const states: Record<string, unknown>[] = [];
    socket.on("state", (state) => states.push(state));
    const refused = await new Promise<string | null>((resolve) => {
        socket.on("connect", () => resolve(null));
        socket.on("connect_error", (error) => resolve(error.message));
    });
    return {
        socket,
        refused,
        states,
        send: (event: string, payload?: unknown) =>
            socket.timeout(5000).emitWithAck(event, payload ?? {}),
        async last() {
            await Bun.sleep(20);
            return states.at(-1);
        },
    };
}

const PHONE = "192.168.1.50";
const exercise = () => Bun.file(join(folder, "sunday.json")).json();

// These run in order, as a Sunday would.
describe("the /host channel", () => {
    test("before a PIN is set, only the laptop gets in, and sees nothing", async () => {
        expect((await dashboard({ from: PHONE })).refused).toBe("pin_not_set");

        const laptop = await dashboard();
        expect(laptop.refused).toBeNull();
        for (const event of ["host:exercises", "host:start", "host:end"]) {
            expect(await laptop.send(event)).toEqual({ ok: false, code: "bad_pin" });
        }
        expect(await laptop.last()).toBeUndefined();
    });

    test("the laptop sets the PIN, and only its hash is kept", async () => {
        const laptop = await dashboard();

        expect(await laptop.send("host:setPin", { pin: "12" })).toMatchObject({ ok: false });
        expect(await laptop.send("host:setPin", { pin: "2468" })).toEqual({ ok: true });
        expect(await laptop.last()).toEqual({ screen: "waiting" });
        expect(settings.get("hostPinHash")).toStartWith("$argon2id$");
        expect(settings.get("hostPinHash")).not.toContain("2468");
    });

    test("another device needs the PIN and can't change it", async () => {
        expect((await dashboard({ from: PHONE })).refused).toBe("bad_pin");

        const phone = await dashboard({ from: PHONE, pin: "2468" });
        expect(phone.refused).toBeNull();
        expect(await phone.send("host:setPin", { pin: "1111" })).toEqual({
            ok: false,
            code: "laptop_only",
        });
    });

    test("old games are for the laptop only", async () => {
        const phone = await dashboard({ from: PHONE, pin: "2468" });
        const laptop = await dashboard({ pin: "2468" });

        for (const event of ["host:oldGames", "host:deleteOldGames"]) {
            expect(await phone.send(event)).toEqual({ ok: false, code: "laptop_only" });
            expect(await laptop.send(event)).toEqual({ ok: true, count: 0 });
        }
    });

    test("five wrong PINs lock that address out, even sent all at once", async () => {
        const from = "192.168.1.66";
        const tries = await Promise.all(
            Array.from({ length: 12 }, () => dashboard({ from, pin: "0000" })),
        );
        const refusals = tries.map((t) => t.refused);

        expect(refusals.filter((r) => r === "bad_pin")).toHaveLength(5);
        expect(refusals.filter((r) => r === "locked_out")).toHaveLength(7);
        expect((await dashboard({ from, pin: "2468" })).refused).toBe("locked_out");
        // Others are not affected, and a minute later it opens again.
        expect((await dashboard({ from: PHONE, pin: "2468" })).refused).toBeNull();
        time.advance(60_000);
        expect((await dashboard({ from, pin: "2468" })).refused).toBeNull();
    });

    test("a new PIN signs the other dashboards out", async () => {
        const phone = await dashboard({ from: PHONE, pin: "2468" });
        const dropped = new Promise<string>((resolve) => phone.socket.on("disconnect", resolve));
        const laptop = await dashboard();
        await laptop.send("host:setPin", { pin: "1357" });

        expect(await dropped).toBe("io server disconnect");
        expect((await dashboard({ from: PHONE, pin: "2468" })).refused).toBe("bad_pin");
    });

    test("runs a game: choose a file, open, play, end, start afresh", async () => {
        const host = await dashboard({ from: PHONE, pin: "1357" });

        expect(await host.send("host:exercises")).toMatchObject({
            ok: true,
            exercises: [{ file: "sunday.json", questionCount: 4 }],
            wifiName: "",
        });
        expect(await host.send("host:openLobby", { file: "../sunday.json", settings: {} })).toEqual(
            { ok: false, code: "invalid_payload" },
        );
        expect(
            await host.send("host:openLobby", { file: "sunday.json", settings: { groupCount: 3 } }),
        ).toEqual({ ok: true });
        await host.send("host:setWifiName", { wifiName: "Church Hall" });

        const lobby = await host.last();
        hostStateSchema.parse(lobby);
        expect(lobby).toMatchObject({ screen: "lobby", join: { wifiName: "Church Hall" } });
        expect(await host.send("host:start")).toEqual({ ok: false, code: "wrong_state" });
        expect(await host.send("host:newGame")).toEqual({ ok: false, code: "wrong_state" });

        game.apply({
            type: "register",
            participantId: crypto.randomUUID(),
            sessionToken: "token",
            fullName: "Ada Obi",
            phone: "08030000001",
        });
        expect(await host.send("host:start")).toEqual({ ok: true });
        time.advance(3000);
        expect(await host.last()).toMatchObject({ screen: "question_open", correct: 1 });
        expect(await host.send("host:skip")).toEqual({ ok: true });
        expect(await host.send("host:pause")).toEqual({ ok: true });
        expect(await host.send("host:resume")).toEqual({ ok: true });
        expect(await host.send("host:end")).toEqual({ ok: true });
        expect(await host.send("host:newGame")).toEqual({ ok: true });
        expect(await host.last()).toEqual({ screen: "waiting" });
    });

    test("the start-up check's warnings go to a signed-in dashboard only", async () => {
        expect(await (await dashboard()).send("host:preflight")).toEqual({
            ok: false,
            code: "bad_pin",
        });
        const host = await dashboard({ pin: "1357" });
        expect(await host.send("host:preflight")).toEqual({ ok: true, warnings: WARNINGS });
    });

    test("activation: asked about any time, but only done between games", async () => {
        const host = await dashboard({ pin: "1357" });
        expect(host.refused).toBeNull();
        expect(await host.send("host:cloud")).toMatchObject({ ok: true, activated: false });
        expect(await host.send("host:checkCloud")).toMatchObject({ ok: true });

        game.reset();
        expect(await host.send("host:activate", { code: "ABCD2345" })).toMatchObject({
            ok: true,
            problems: ["No cloud is set up."],
        });
        game.apply({ type: "load_exercise", package: await exercise() });
        game.apply({ type: "open_lobby", sessionId: crypto.randomUUID(), settings: {} });
        const during = { ok: false, code: "wrong_state" };
        expect(await host.send("host:activate", { code: "ABCD2345" })).toEqual(during);
        expect(await host.send("host:checkCloud")).toEqual(during);
    });
});
