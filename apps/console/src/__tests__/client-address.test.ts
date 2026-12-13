import { describe, expect, test } from "bun:test";
import { clientOf } from "../client-address";

const from = (address: string, headers: Record<string, string> = {}) =>
    clientOf({ address, headers: { host: "localhost:4747", ...headers } });

describe("who is connecting", () => {
    test.each(["127.0.0.1", "::1", "::ffff:127.0.0.1"])("%s is the laptop", (address) => {
        expect(from(address).onLaptop).toBe(true);
    });

    test("a phone on the Wi-Fi is not, whatever it claims", () => {
        const phone = from("192.168.1.50", { "x-forwarded-for": "127.0.0.1" });
        expect(phone).toEqual({ address: "192.168.1.50", onLaptop: false });
    });

    test("someone relayed by the tunnel or the dev server is not", () => {
        expect(from("127.0.0.1", { "x-forwarded-for": "102.89.1.2" })).toEqual({
            address: "102.89.1.2",
            onLaptop: false,
        });
        // A forged first entry doesn't help: the relay adds the true one after it.
        const forged = from("127.0.0.1", { "x-forwarded-for": "127.0.0.1, 102.89.1.2" });
        expect(forged).toEqual({ address: "102.89.1.2", onLaptop: false });
    });

    test("the laptop's own browser through the dev server is", () => {
        expect(from("127.0.0.1", { "x-forwarded-for": "::1" }).onLaptop).toBe(true);
    });

    test.each<Record<string, string>>([
        { origin: "https://evil.example" },
        { origin: "null" },
        // A web address made to point at the laptop.
        { host: "evil.example:4747" },
        // Someone using the online tunnel, even if no forwarding header arrived.
        { host: "quiet-river.trycloudflare.com" },
    ])("another website in the laptop's browser is not: %p", (headers) => {
        expect(from("127.0.0.1", headers).onLaptop).toBe(false);
    });
});
