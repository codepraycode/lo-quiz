import { describe, expect, test } from "bun:test";
import {
    createPreflight,
    LOW_MEMORY_GB,
    type PreflightFacts,
    preflightWarnings,
} from "../preflight";

const GB = 1024 ** 3;
const HEALTHY: PreflightFacts = {
    freeMemoryBytes: 4 * GB,
    freeDiskBytes: 20 * GB,
    lanAddress: "192.168.1.20",
    wantedPort: 4747,
    port: 4747,
};
const warn = (changes: Partial<PreflightFacts>) => preflightWarnings({ ...HEALTHY, ...changes });

describe("the start-up check", () => {
    test("says nothing about a healthy laptop", () => {
        expect(warn({})).toEqual([]);
    });

    test("warns when less than 1 GB of disk is free, and says how much", () => {
        expect(warn({ freeDiskBytes: 0.5 * GB })).toEqual([
            "Only 0.5 GB of disk space is free. Free up at least 1 GB so the game can be saved.",
        ]);
        expect(warn({ freeDiskBytes: 1 * GB })).toEqual([]);
    });

    test("warns when less than 1 GB of memory is free", () => {
        expect(LOW_MEMORY_GB).toBe(1);
        expect(warn({ freeMemoryBytes: 0.7 * GB })).toEqual([
            "Only 0.7 GB of memory is free. Close other programs, such as browser tabs, before the game.",
        ]);
        expect(warn({ freeMemoryBytes: 1 * GB })).toEqual([]);
    });

    test("warns when the laptop is on no network", () => {
        expect(warn({ lanAddress: null })).toEqual([
            "This laptop isn't connected to a network. Phones can't join until it is on the room's Wi-Fi.",
        ]);
    });

    test("warns when another port had to be used", () => {
        const [warning] = warn({ port: 4748 });
        expect(warning).toContain("Port 4747 was in use by another program");
        expect(warning).toContain("using 4748");
    });

    test("does not warn about what it could not read", () => {
        expect(warn({ freeMemoryBytes: null, freeDiskBytes: null })).toEqual([]);
    });

    test("lists every problem at once", () => {
        expect(
            warn({ freeDiskBytes: 0, freeMemoryBytes: 0, lanAddress: null, port: 4750 }),
        ).toHaveLength(4);
    });

    test("measures again each time it is asked", () => {
        let freeMemoryBytes = 4 * GB;
        const preflight = createPreflight({
            dataDir: "",
            wantedPort: 4747,
            port: 4747,
            measure: () => ({ ...HEALTHY, freeMemoryBytes }),
        });
        expect(preflight()).toEqual([]);
        freeMemoryBytes = 0.2 * GB;
        expect(preflight()).toHaveLength(1);
    });

    test("measures the real laptop without failing", () => {
        const warnings = createPreflight({ dataDir: ".", wantedPort: 4747, port: 4747 })();
        expect(Array.isArray(warnings)).toBe(true);
    });
});
