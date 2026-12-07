import { describe, expect, test } from "bun:test";
import { toCsv } from "../csv";

const lines = (...rows: Parameters<typeof toCsv>[0]) => toCsv(rows).slice(1).split("\r\n");

describe("CSV", () => {
    test("starts with the UTF-8 mark and ends each row with CRLF", () => {
        const file = toCsv([["Name"], ["Ọlá"]]);
        expect(new TextEncoder().encode(file).slice(0, 3)).toEqual(new Uint8Array([239, 187, 191]));
        expect(file.slice(1)).toBe("Name\r\nỌlá\r\n");
    });

    test("quotes only what needs it", () => {
        expect(lines(['Say "yes", then go', "two\nlines", "plain", 66.67, 0, null])[0]).toBe(
            '"Say ""yes"", then go","two\nlines",plain,66.67,0,',
        );
    });

    test("keeps a phone number's +, and a score from becoming a date", () => {
        expect(lines(["+2348030000001"])[0]).toBe('"=""+2348030000001"""');
        expect(lines(["2/3"])[0]).toBe('"=""2/3"""');
    });

    test.each(['=HYPERLINK("x")', "+1+1", "-2", "@SUM(A1)", "\tx"])(
        "never lets %j run as a formula",
        (typed) => {
            expect(lines([typed])[0]?.replace(/^"/, "")).toStartWith("'");
        },
    );
});
