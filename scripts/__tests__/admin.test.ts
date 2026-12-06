import { afterAll, describe, expect, test } from "bun:test";
import { createAdmin } from "../admin";

const calls: { path: string; apikey: string | null; body: unknown }[] = [];
let profileStatus = 201;

// Stands in for Supabase, so the test needs no project or keys.
const fake = Bun.serve({
    port: 0,
    async fetch(request) {
        const path = new URL(request.url).pathname;
        calls.push({ path, apikey: request.headers.get("apikey"), body: await request.json() });
        if (path === "/auth/v1/admin/users") return Response.json({ id: "user-1" });
        return Response.json([], { status: profileStatus });
    },
});
afterAll(() => fake.stop(true));

const project = { url: fake.url.href, secretKey: "test-key" };
const admin = { email: "a@example.com", password: "a long password", name: "Ada" };

describe("createAdmin", () => {
    test("creates the user, then the admin profile", async () => {
        await createAdmin(project, admin);
        expect(calls.map((call) => call.path)).toEqual([
            "/auth/v1/admin/users",
            "/rest/v1/admin_profile",
        ]);
        expect(calls.every((call) => call.apikey === "test-key")).toBe(true);
        expect(calls[1]?.body).toEqual({ user_id: "user-1", name: "Ada" });
    });

    test("reports a failure", () => {
        profileStatus = 403;
        expect(createAdmin(project, admin)).rejects.toThrow("403");
    });
});
