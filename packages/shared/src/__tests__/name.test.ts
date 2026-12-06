import { describe, expect, test } from "bun:test";
import { fullNameSchema, normaliseName } from "../name";

describe("normaliseName", () => {
    test("trims and collapses spaces", () => {
        expect(normaliseName("  Ada   Obi ")).toBe("Ada Obi");
    });

    test.each(["Ọláwálé Adéyẹmí", "Mary-Jane O'Brien", "J. K. Eze", "Al"])("accepts %s", (name) => {
        expect(normaliseName(name)).toBe(name);
    });

    test("turns a curly apostrophe into a plain one", () => {
        expect(normaliseName("O’Brien")).toBe("O'Brien");
    });

    test.each(["", "A", "Ada123", "<script>", "...", "a".repeat(61)])("rejects %p", (name) => {
        expect(normaliseName(name)).toBeNull();
    });

    test("schema outputs the cleaned name", () => {
        expect(fullNameSchema.parse(" Ada  Obi ")).toBe("Ada Obi");
        expect(fullNameSchema.safeParse("9").success).toBe(false);
    });
});
