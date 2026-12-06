import { describe, expect, test } from "bun:test";
import { normalisePhone, phoneSchema } from "../phone";

describe("normalisePhone", () => {
    test.each([
        "0803 123 4567",
        "08031234567",
        "2348031234567",
        "+234 803 123 4567",
        "8031234567",
        "(0803)-123.4567",
    ])("accepts %s", (input) => {
        expect(normalisePhone(input)).toBe("+2348031234567");
    });

    test.each([
        "",
        "0603 123 4567",
        "0823 123 4567",
        "080312345",
        "080312345678",
        "+44 7911 123456",
        "0803abc4567",
    ])("rejects %p", (input) => {
        expect(normalisePhone(input)).toBeNull();
    });

    test("schema outputs the normalised number", () => {
        expect(phoneSchema.parse("0803 123 4567")).toBe("+2348031234567");
        expect(phoneSchema.safeParse("123").success).toBe(false);
    });
});
