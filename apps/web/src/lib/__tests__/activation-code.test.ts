import { describe, expect, test } from "bun:test";
import { normaliseActivationCode } from "@lo-quiz/shared";
import { generateActivationCode, hashActivationCode } from "../activation-code";

describe("activation code generator", () => {
    test("makes codes that are accepted when typed back", () => {
        const codes = Array.from({ length: 200 }, () => generateActivationCode());
        for (const code of codes) expect(normaliseActivationCode(code)).toBe(code);
        expect(new Set(codes).size).toBe(codes.length);
    });

    test("can use both ends of the alphabet", () => {
        expect(generateActivationCode(() => 0)).toBe("22222222");
        expect(generateActivationCode((below) => below - 1)).toBe("ZZZZZZZZ");
    });

    test("stores a SHA-256, not the code", () => {
        const hash = hashActivationCode("ABCD2345");
        expect(hash).toMatch(/^[0-9a-f]{64}$/);
        expect(hash).toBe(hashActivationCode("ABCD2345"));
        expect(hash).not.toBe(hashActivationCode("ABCD2346"));
    });
});
