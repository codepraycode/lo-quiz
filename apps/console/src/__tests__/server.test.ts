import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import type { AddressInfo } from "node:net";
import { PROTOCOL_VERSION, syncClockSchema } from "@lo-quiz/shared";
import { io as connect } from "socket.io-client";
import { createConsoleServer } from "../server";

const server = createConsoleServer();
let url = "";

beforeAll(async () => {
    await new Promise<void>((resolve) => server.http.listen(0, "127.0.0.1", resolve));
    url = `http://127.0.0.1:${(server.http.address() as AddressInfo).port}`;
});
afterAll(async () => {
    await server.io.close();
});

function firstEvent(namespace: string, v: number): Promise<{ event: string; data: unknown }> {
    const socket = connect(`${url}${namespace}`, { auth: { v }, reconnection: false });
    return new Promise((resolve) => {
        const done = (event: string, data: unknown) => {
            socket.close();
            resolve({ event, data });
        };
        socket.on("sync:clock", (data) => done("sync:clock", data));
        socket.on("connect_error", (error) => done("connect_error", error.message));
    });
}

describe("console server", () => {
    test("/health is open to any origin", async () => {
        const response = await fetch(`${url}/health`);
        expect(response.headers.get("access-control-allow-origin")).toBe("*");
        expect(await response.json()).toEqual({ ok: true, app: "lo-quiz" });
    });

    test.each(["/play", "/screen"])("%s sends the clock on connect", async (namespace) => {
        const { event, data } = await firstEvent(namespace, PROTOCOL_VERSION);
        expect(event).toBe("sync:clock");
        expect(syncClockSchema.safeParse(data).success).toBe(true);
    });

    test("refuses another protocol version", async () => {
        const result = await firstEvent("/play", PROTOCOL_VERSION + 1);
        expect(result).toEqual({ event: "connect_error", data: "protocol_mismatch" });
    });
});
