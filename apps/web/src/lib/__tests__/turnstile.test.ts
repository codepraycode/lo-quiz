import { describe, expect, spyOn, test } from "bun:test";
import { passesTurnstile, turnstileKeys } from "../turnstile";

const answer = (body: string) => async () => new Response(body);

describe("the bot check", () => {
    test("is off unless both keys are set", () => {
        expect(turnstileKeys({})).toBeNull();
        expect(turnstileKeys({ TURNSTILE_SITE_KEY: "a" })).toBeNull();
        expect(turnstileKeys({ TURNSTILE_SITE_KEY: "a", TURNSTILE_SECRET_KEY: "b" })).toEqual({
            site: "a",
            secret: "b",
        });
    });

    test("passes only what Cloudflare accepts", async () => {
        expect(await passesTurnstile("s", "token", answer('{"success":true}'))).toBe(true);
        expect(await passesTurnstile("s", "token", answer('{"success":false}'))).toBe(false);
        expect(await passesTurnstile("s", undefined, answer('{"success":true}'))).toBe(false);
    });

    test("refuses, and logs why, when the answer can't be read", async () => {
        // The log is the point, so keep it out of the test output.
        const log = spyOn(console, "error").mockImplementation(() => {});
        expect(await passesTurnstile("s", "token", answer("<html>"))).toBe(false);
        expect(log).toHaveBeenCalledTimes(1);
        log.mockRestore();
    });
});
