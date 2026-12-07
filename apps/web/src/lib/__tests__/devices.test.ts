import { describe, expect, test } from "bun:test";
import { describeProfile, showTime } from "../devices";

describe("devices page", () => {
    test("describes the machine, leaving out what is missing", () => {
        expect(
            describeProfile({ osName: "Windows 11", arch: "x64", totalMemoryBytes: 8 * 1024 ** 3 }),
        ).toEqual(["Windows 11 · x64", "8.0 GB memory"]);
        expect(describeProfile(null)).toEqual([]);
        expect(describeProfile({ cpuCores: "many" })).toEqual([]);
    });

    test("shows times as in Nigeria", () => {
        expect(showTime("2026-12-13T23:30:00Z")).toBe("14 Dec 2026, 00:30");
    });
});
