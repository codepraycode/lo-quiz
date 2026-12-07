import { afterAll, describe, expect, test } from "bun:test";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { HEALTH_RESPONSE } from "@lo-quiz/shared";
import { choosePort, PORT_TRIES, type Probes, thisComputer } from "../port";

/** Ports in `busy` are taken; those in `loQuiz` are taken by a Lo! Quiz console. */
const probes = (busy: number[], loQuiz: number[] = []): Probes => ({
    isFree: async (port) => !busy.includes(port) && !loQuiz.includes(port),
    isLoQuiz: async (port) => loQuiz.includes(port),
});

describe("choosing the port", () => {
    test("uses the port asked for when it is free", async () => {
        expect(await choosePort(4747, probes([]))).toEqual({ ok: true, port: 4747 });
    });

    test("uses the next free port when another program has it", async () => {
        expect(await choosePort(4747, probes([4747]))).toEqual({ ok: true, port: 4748 });
        expect(await choosePort(4747, probes([4747, 4748, 4749]))).toEqual({
            ok: true,
            port: 4750,
        });
    });

    test("never starts a second copy when Lo! Quiz has the port", async () => {
        expect(await choosePort(4747, probes([], [4747]))).toEqual({
            ok: false,
            reason: "lo_quiz_running",
        });
    });

    test("never starts a second copy when Lo! Quiz is on a fallback port", async () => {
        expect(await choosePort(4747, probes([4747], [4748]))).toEqual({
            ok: false,
            reason: "lo_quiz_running",
        });
    });

    test("gives up after a few tries", async () => {
        const taken = Array.from({ length: PORT_TRIES + 1 }, (_, i) => 4747 + i);
        expect(await choosePort(4747, probes(taken))).toEqual({ ok: false, reason: "none_free" });
    });

    test("stays below the highest port number", async () => {
        expect(await choosePort(65535, probes([65535]))).toEqual({
            ok: false,
            reason: "none_free",
        });
    });
});

describe("looking at this computer's ports", () => {
    const servers: Server[] = [];
    afterAll(() => {
        for (const server of servers) server.close();
    });

    const listen = (respond: (server: Server) => void) =>
        new Promise<number>((resolve) => {
            const server = createServer();
            respond(server);
            servers.push(server);
            server.listen(0, "0.0.0.0", () => resolve((server.address() as AddressInfo).port));
        });

    test("a port in use is not free, and an unused one is", async () => {
        const busy = await listen(() => {});
        expect(await thisComputer.isFree(busy)).toBe(false);
        servers.pop()?.close();
        await Bun.sleep(20);
        expect(await thisComputer.isFree(busy)).toBe(true);
    });

    test("tells a Lo! Quiz console from another program", async () => {
        const quiz = await listen((server) =>
            server.on("request", (_req, res) => res.end(JSON.stringify(HEALTH_RESPONSE))),
        );
        const other = await listen((server) =>
            server.on("request", (_req, res) => res.end("<html>hello</html>")),
        );
        expect(await thisComputer.isLoQuiz(quiz)).toBe(true);
        expect(await thisComputer.isLoQuiz(other)).toBe(false);
    });

    test("a real busy port moves the choice to a free one", async () => {
        const busy = await listen(() => {});
        const choice = await choosePort(busy);
        expect(choice.ok && choice.port > busy).toBe(true);
    });
});
