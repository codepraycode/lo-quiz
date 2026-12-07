import { describe, expect, test } from "bun:test";
import { formatGamePin, gamePin, gamePinSchema, normaliseGamePin } from "../game-pin";

const SESSION = "4f1c2a9e-7b3d-4c58-9a10-5e6f7a8b9c0d";

describe("gamePin", () => {
    test("is six digits that never start with 0", () => {
        for (const id of [
            SESSION,
            "00000000-0000-4000-8000-000000000000",
            "ffffffff-ffff-4fff-bfff-ffffffffffff",
        ]) {
            expect(gamePinSchema.safeParse(gamePin(id)).success).toBe(true);
        }
    });

    test("is the same every time for the same session", () => {
        expect(gamePin(SESSION)).toBe(gamePin(SESSION));
    });

    test("differs between sessions", () => {
        expect(gamePin(SESSION)).not.toBe(gamePin("0a1b2c3d-7b3d-4c58-9a10-5e6f7a8b9c0d"));
    });

    test("covers the whole range, at both ends", () => {
        expect(gamePin("00000000-0000-4000-8000-000000000000")).toBe("100000");
        // 0xffffffff % 900000 = 167295, and the PIN starts at 100000.
        expect(gamePin("ffffffff-ffff-4fff-bfff-ffffffffffff")).toBe("267295");
    });

    test("something that isn't an id still gives a usable PIN", () => {
        expect(gamePinSchema.safeParse(gamePin("not an id")).success).toBe(true);
    });
});

describe("normaliseGamePin", () => {
    test.each(["482913", "482 913", " 482-913 ", "4 8 2 9 1 3"])("accepts %p", (input) => {
        expect(normaliseGamePin(input)).toBe("482913");
    });

    test.each(["", "48291", "4829134", "082913", "48a913", "+482913"])("rejects %p", (input) => {
        expect(normaliseGamePin(input)).toBeNull();
    });
});

test("formatGamePin groups the digits in threes", () => {
    expect(formatGamePin("482913")).toBe("482 913");
});
