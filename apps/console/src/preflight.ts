// The start-up check: is this laptop in a fit state to run a game? (spec §5.2)
// It only warns. Nothing here stops the console or a game.

import { statfsSync } from "node:fs";
import { freemem } from "node:os";
import { DEVICE_REQUIREMENTS } from "@lo-quiz/shared";
import { lanAddress } from "./join-address";

const GB = 1024 ** 3;

/** Below this much free memory right now, the game may stutter. */
export const LOW_MEMORY_GB = 1;

/** What was measured. null means it could not be read, which is not worth a warning. */
export type PreflightFacts = {
    freeMemoryBytes: number | null;
    freeDiskBytes: number | null;
    /** The laptop's address on the room's network, or null if it isn't on one. */
    lanAddress: string | null;
    /** The port asked for, and the one the console is really using. */
    wantedPort: number;
    port: number;
};

const gigabytes = (bytes: number) => (bytes / GB).toFixed(1);

/** Plain sentences for the host. Empty when all is well. */
export function preflightWarnings(facts: PreflightFacts): string[] {
    const warnings: string[] = [];
    const minimumDisk = DEVICE_REQUIREMENTS.minimum.freeDiskGb;

    if (facts.freeDiskBytes !== null && facts.freeDiskBytes < minimumDisk * GB) {
        warnings.push(
            `Only ${gigabytes(facts.freeDiskBytes)} GB of disk space is free. ` +
                `Free up at least ${minimumDisk} GB so the game can be saved.`,
        );
    }
    if (facts.freeMemoryBytes !== null && facts.freeMemoryBytes < LOW_MEMORY_GB * GB) {
        warnings.push(
            `Only ${gigabytes(facts.freeMemoryBytes)} GB of memory is free. ` +
                "Close other programs, such as browser tabs, before the game.",
        );
    }
    if (facts.lanAddress === null) {
        warnings.push(
            "This laptop isn't connected to a network. Phones can't join until it is on the room's Wi-Fi.",
        );
    }
    if (facts.port !== facts.wantedPort) {
        warnings.push(
            `Port ${facts.wantedPort} was in use by another program, so Lo! Quiz is using ${facts.port}. ` +
                "The address on the TV is right, but phones need it exactly as shown.",
        );
    }
    return warnings;
}

function freeDisk(folder: string): number | null {
    try {
        const { bavail, bsize } = statfsSync(folder);
        return bavail * bsize;
    } catch {
        return null;
    }
}

type Options = {
    /** Where the program keeps its data: the disk that matters. */
    dataDir: string;
    wantedPort: number;
    port: number;
    /** For tests. */
    measure?: () => Omit<PreflightFacts, "wantedPort" | "port">;
};

/** Measures again each time it is called, as memory and the network change. */
export function createPreflight({ dataDir, wantedPort, port, measure }: Options) {
    const read =
        measure ??
        (() => ({
            freeMemoryBytes: freemem(),
            freeDiskBytes: freeDisk(dataDir),
            lanAddress: lanAddress(),
        }));
    return () => preflightWarnings({ ...read(), wantedPort, port });
}
export type Preflight = ReturnType<typeof createPreflight>;
