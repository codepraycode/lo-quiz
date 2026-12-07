import { describe, expect, test } from "bun:test";
import { checkEligibility } from "../device";

const GB = 1024 ** 3;
const good = {
    os: "windows" as const,
    osVersion: "10.0.19045",
    arch: "x64",
    cpuCores: 4,
    totalMemoryBytes: 8 * GB,
    freeDiskBytes: 20 * GB,
};
const check = (changes: Partial<Parameters<typeof checkEligibility>[0]>) =>
    checkEligibility({ ...good, ...changes });

describe("laptop eligibility", () => {
    test("a good laptop has nothing to say", () => {
        expect(check({})).toEqual({ eligible: true, reasons: [], warnings: [] });
    });

    test("operating system", () => {
        expect(check({ osVersion: "6.3.9600" }).eligible).toBe(false);
        expect(check({ os: "macos", osVersion: "11.7" }).eligible).toBe(false);
        expect(check({ os: "macos", osVersion: "12.0" }).eligible).toBe(true);
        expect(check({ os: "macos", osVersion: "" }).eligible).toBe(false);
        expect(check({ os: "linux", osVersion: "26.04", arch: "arm64" }).eligible).toBe(true);
        expect(check({ os: "other" }).eligible).toBe(false);
        expect(check({ arch: "ia32" }).reasons).toEqual(["A 64-bit computer is needed."]);
    });

    test("memory is judged as fitted, not as reported", () => {
        // What real 4 GB, 8 GB and 3 GB machines report.
        expect(check({ totalMemoryBytes: 3.8 * GB }).eligible).toBe(true);
        expect(check({ totalMemoryBytes: 7.1 * GB }).warnings).toEqual([]);
        expect(check({ totalMemoryBytes: 2.9 * GB }).eligible).toBe(false);
        expect(check({ totalMemoryBytes: 3.8 * GB }).warnings).toHaveLength(1);
    });

    test("disk and cores: refused below the minimum, warned below the recommended", () => {
        expect(check({ freeDiskBytes: 0.9 * GB }).eligible).toBe(false);
        expect(check({ freeDiskBytes: 1.5 * GB })).toMatchObject({ eligible: true });
        expect(check({ freeDiskBytes: 1.5 * GB }).warnings).toHaveLength(1);
        expect(check({ cpuCores: 1 }).eligible).toBe(false);
    });

    test("gives every reason at once", () => {
        expect(check({ cpuCores: 1, freeDiskBytes: 0, arch: "ia32" }).reasons).toHaveLength(3);
    });
});
