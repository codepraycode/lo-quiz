import { describe, expect, test } from "bun:test";
import { tmpdir } from "node:os";
import { checkEligibility } from "@lo-quiz/shared";
import { collectDeviceProfile, fingerprint, type Machine, thisMachine } from "../device-profile";

// Made-up ids, in the shapes each system prints them.
const REG = `
HKEY_LOCAL_MACHINE\\SOFTWARE\\Microsoft\\Cryptography
    MachineGuid    REG_SZ    11112222-3333-4444-5555-666677778888
`;
const IOREG = `  "IOPlatformUUID" = "AAAABBBB-CCCC-DDDD-EEEE-FFFF00001111"`;

const machine = (changes: Partial<Machine>): Machine => ({
    platform: "linux",
    arch: "x64",
    release: "6.8.0",
    version: "",
    hostname: "hall-laptop",
    cpus: [{ model: "Test CPU " }, { model: "Test CPU " }],
    totalMemoryBytes: 8_000_000_000,
    readFile: (path) =>
        path === "/etc/machine-id"
            ? "0123456789abcdef\n"
            : 'PRETTY_NAME="Ubuntu 26.04"\nVERSION_ID="26.04"\n',
    run: () => null,
    freeDiskBytes: () => 5_000_000_000,
    ...changes,
});

const profileOf = (changes: Partial<Machine> = {}) =>
    collectDeviceProfile({ dataDir: "/data", consoleVersion: "1.2.3" }, machine(changes));

describe("device profile", () => {
    test("linux", () => {
        expect(profileOf()).toMatchObject({
            os: "linux",
            osName: "Ubuntu 26.04",
            osVersion: "26.04",
            cpuModel: "Test CPU",
            cpuCores: 2,
            consoleVersion: "1.2.3",
        });
    });

    test("windows", () => {
        const profile = profileOf({
            platform: "win32",
            version: "Windows 11 Pro",
            release: "10.0.26100",
            run: () => REG,
        });
        expect(profile).toMatchObject({ os: "windows", osName: "Windows 11 Pro" });
        expect(checkEligibility(profile).eligible).toBe(true);
    });

    test("macOS uses the product version, not the kernel's", () => {
        const profile = profileOf({
            platform: "darwin",
            release: "23.2.0",
            run: ([command]) => (command === "sw_vers" ? "14.2\n" : IOREG),
        });
        expect(profile).toMatchObject({ os: "macos", osVersion: "14.2" });
    });

    test("the fingerprint is stable, differs by machine and never holds the id", () => {
        const first = fingerprint(machine({}));
        expect(fingerprint(machine({}))).toBe(first);
        expect(fingerprint(machine({ readFile: () => "fedcba9876543210" }))).not.toBe(first);
        expect(JSON.stringify(profileOf())).not.toContain("0123456789abcdef");
    });

    test("without an id it stops, rather than share a fingerprint", () => {
        expect(() => fingerprint(machine({ readFile: () => null }))).toThrow("identity");
        expect(() => fingerprint(machine({ readFile: () => "\n" }))).toThrow("identity");
        expect(() => fingerprint(machine({ platform: "win32" }))).toThrow("identity");
    });

    test("reads the computer running the tests", () => {
        const profile = collectDeviceProfile(
            { dataDir: tmpdir(), consoleVersion: "0.0.0-dev" },
            thisMachine(),
        );
        expect(profile.cpuCores).toBeGreaterThan(0);
        expect(profile.os).not.toBe("other");
    });
});
