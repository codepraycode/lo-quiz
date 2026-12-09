import { describe, expect, test } from "bun:test";
import { deviceDetails, showTime, systemOfProfile } from "../devices";

const row = {
    console_version: "0.1.2",
    created_at: "2026-12-07T04:04:00Z",
    last_seen_at: null,
    fingerprint_hash: "0123456789abcdef0123",
};

describe("devices page", () => {
    test("lists what the laptop said, leaving out what is missing", () => {
        const details = deviceDetails(
            {
                deviceName: "hall-laptop",
                osName: "Windows 11",
                osVersion: "10.0.22631",
                totalMemoryBytes: 8 * 1024 ** 3,
            },
            row,
        );
        expect(details).toContainEqual({ label: "Computer name", value: "hall-laptop" });
        expect(details).toContainEqual({ label: "System", value: "Windows 11 10.0.22631" });
        expect(details).toContainEqual({ label: "Memory", value: "8.0 GB" });
        expect(details).toContainEqual({ label: "Last seen", value: "never" });
        expect(details).toContainEqual({ label: "Machine ID", value: "0123456789ab" });
        expect(details.some((detail) => detail.label === "Processor")).toBe(false);
    });

    test("still works when the stored profile is unreadable", () => {
        expect(deviceDetails(null, row).map((detail) => detail.label)).toEqual([
            "Lo! Quiz version",
            "Activated",
            "Last seen",
            "Machine ID",
        ]);
        expect(deviceDetails({ cpuCores: "many" }, row)).toHaveLength(4);
    });

    test("picks the logo from the laptop's system", () => {
        expect(systemOfProfile({ os: "macos" })).toBe("mac");
        expect(systemOfProfile({ os: "linux" })).toBe("linux");
        expect(systemOfProfile({ os: "other" })).toBeNull();
        expect(systemOfProfile(null)).toBeNull();
    });

    test("shows times as in Nigeria", () => {
        expect(showTime("2026-12-13T23:30:00Z")).toBe("14 Dec 2026, 00:30");
    });
});
