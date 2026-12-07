import { describe, expect, test } from "bun:test";
import { needsSignIn, type SignInSteps, signInAdmin } from "../access";

describe("needsSignIn", () => {
    test.each(["/admin", "/admin/", "/admin/devices", "/admin/exercises/1/results"])(
        "%s is for admins",
        (path) => expect(needsSignIn(path)).toBe(true),
    );

    test.each(["/", "/join", "/submit/abc", "/admin/login", "/administrators"])(
        "%s is open",
        (path) => expect(needsSignIn(path)).toBe(false),
    );
});

describe("signInAdmin", () => {
    function steps({ userId = "u1" as string | null, admin = true } = {}) {
        const calls: string[] = [];
        const fake: SignInSteps = {
            signIn: async ({ email }) => {
                calls.push(`signIn ${email}`);
                return userId;
            },
            isAdmin: async () => {
                calls.push("isAdmin");
                return admin;
            },
            signOut: async () => {
                calls.push("signOut");
            },
        };
        return { calls, fake };
    }
    const input = { email: " lead@example.com ", password: "a-long-password" };

    test("an admin gets in", async () => {
        const { calls, fake } = steps();
        expect(await signInAdmin(input, fake)).toBeNull();
        expect(calls).toEqual(["signIn lead@example.com", "isAdmin"]);
    });

    test("a wrong password goes no further", async () => {
        const { calls, fake } = steps({ userId: null });
        expect(await signInAdmin(input, fake)).toBe("Wrong email or password.");
        expect(calls).toEqual(["signIn lead@example.com"]);
    });

    test("an account without an admin profile is signed straight out", async () => {
        const { calls, fake } = steps({ admin: false });
        expect(await signInAdmin(input, fake)).toContain("isn't an admin");
        expect(calls.at(-1)).toBe("signOut");
    });

    test.each([{}, { email: "not-an-email", password: "x" }, { email: "a@b.co", password: "" }])(
        "bad input %p is not sent to Supabase",
        async (bad) => {
            const { calls, fake } = steps();
            expect(await signInAdmin(bad, fake)).not.toBeNull();
            expect(calls).toEqual([]);
        },
    );
});
