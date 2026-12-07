import { describe, expect, test } from "bun:test";
import { CHURCH_NAME_LENGTH, churchNameSchema } from "../church";

describe("the church name", () => {
    test("is trimmed", () => {
        expect(churchNameSchema.parse("  Grace Parish ")).toBe("Grace Parish");
    });

    test("must be there, and not too long", () => {
        expect(churchNameSchema.safeParse("   ").success).toBe(false);
        expect(churchNameSchema.safeParse("a".repeat(CHURCH_NAME_LENGTH)).success).toBe(true);
        expect(churchNameSchema.safeParse("a".repeat(CHURCH_NAME_LENGTH + 1)).success).toBe(false);
    });
});
