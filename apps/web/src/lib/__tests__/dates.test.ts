import { describe, expect, test } from "bun:test";
import { atNigerianHour, cutoffText, dateText, longCutoff, longDate, sunday } from "../dates";

const day = (text: string) => new Date(`${text}T00:00:00Z`);

describe("long dates", () => {
    test("reads a plain date back with its weekday", () => {
        expect(longDate("2026-12-13")).toBe("Sunday, 13 December 2026");
    });

    test("does not read text that is not a real date", () => {
        expect(longDate("")).toBeNull();
        expect(longDate("2026-02-30")).toBeNull();
        expect(longDate("13/12/2026")).toBeNull();
    });
});

describe("the Sunday for a Sunday School quiz", () => {
    test("is today when today is a Sunday", () => {
        expect(dateText(sunday(day("2026-12-13")))).toBe("2026-12-13");
    });

    test("is the coming Sunday on any other day", () => {
        expect(dateText(sunday(day("2026-12-07")))).toBe("2026-12-13"); // a Monday
        expect(dateText(sunday(day("2026-12-12")))).toBe("2026-12-13"); // the Saturday before
    });

    test("can be the Sunday after", () => {
        expect(dateText(sunday(day("2026-12-07"), 1))).toBe("2026-12-20");
    });
});

describe("cut-offs in Nigerian time", () => {
    test("is an hour ahead of UTC", () => {
        expect(cutoffText(Date.parse("2026-12-12T17:00:00Z"))).toBe("2026-12-12T18:00");
    });

    test("puts a clock hour on a date", () => {
        expect(atNigerianHour(day("2026-12-12"), 18)).toBe("2026-12-12T18:00");
        expect(atNigerianHour(day("2026-12-12"), 21)).toBe("2026-12-12T21:00");
    });

    test("is said in words", () => {
        expect(longCutoff("2026-12-12T18:00")).toBe("Saturday 12 December 6:00 pm");
        expect(longCutoff("2026-12-12T09:05")).toBe("Saturday 12 December 9:05 am");
        expect(longCutoff("nonsense")).toBeNull();
    });
});
