import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import type { AddressInfo } from "node:net";
import { NOT_FOUND_PAGE } from "../not-found-page";
import { createConsoleServer } from "../server";

// A release has the screens inside it; here one stands for them.
const server = createConsoleServer({ assets: new Map([["/index.html", import.meta.path]]) });
let url = "";

beforeAll(async () => {
    await new Promise<void>((resolve) => server.http.listen(0, "127.0.0.1", resolve));
    url = `http://127.0.0.1:${(server.http.address() as AddressInfo).port}`;
});
afterAll(async () => {
    await server.io.close();
});

describe("an address the console does not serve", () => {
    test("shows a person the way back, as a 404 page", async () => {
        const response = await fetch(`${url}/nope`, { headers: { accept: "text/html" } });
        expect(response.status).toBe(404);
        expect(response.headers.get("content-type")).toContain("text/html");
        const page = await response.text();
        for (const link of ['href="/"', 'href="/host"', 'href="/tv"']) {
            expect(page).toContain(link);
        }
    });

    test("tells anything else in plain words", async () => {
        const response = await fetch(`${url}/nope`);
        expect(response.status).toBe(404);
        expect(await response.text()).toBe("Not found");
    });

    test("needs nothing from the internet, because the room may have none", () => {
        expect(NOT_FOUND_PAGE).not.toMatch(/https?:\/\//);
        expect(NOT_FOUND_PAGE).not.toContain("<script");
    });
});
