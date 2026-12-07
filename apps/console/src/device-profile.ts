// Finds out what this laptop is, for activation (spec §5.1).
import { createHash } from "node:crypto";
import { readFileSync, statfsSync } from "node:fs";
import { arch, cpus, hostname, platform, release, totalmem, version } from "node:os";
import { type DeviceProfile, deviceProfileSchema } from "@lo-quiz/shared";

/** Never change this: every activated laptop would look like a different machine. */
const FINGERPRINT_SALT = "lo-quiz-device-v1";

/** What is asked of the machine, so the rest can be tested without one. */
export type Machine = {
    platform: string;
    arch: string;
    release: string;
    version: string;
    hostname: string;
    cpus: { model: string }[];
    totalMemoryBytes: number;
    readFile: (path: string) => string | null;
    /** The command's output, or null if it failed. */
    run: (command: string[]) => string | null;
    freeDiskBytes: (folder: string) => number;
};

export const thisMachine = (): Machine => ({
    platform: platform(),
    arch: arch(),
    release: release(),
    version: version(),
    hostname: hostname(),
    cpus: cpus(),
    totalMemoryBytes: totalmem(),
    readFile(path) {
        try {
            return readFileSync(path, "utf8");
        } catch {
            return null;
        }
    },
    run(command) {
        try {
            const result = Bun.spawnSync(command, { stderr: "ignore" });
            return result.success ? result.stdout.toString() : null;
        } catch {
            return null;
        }
    },
    freeDiskBytes(folder) {
        const { bavail, bsize } = statfsSync(folder);
        return bavail * bsize;
    },
});

/** The operating system's own id for this installation. It must never be sent anywhere. */
function machineId(machine: Machine): string | null {
    if (machine.platform === "win32") {
        const key = "HKLM\\SOFTWARE\\Microsoft\\Cryptography";
        const output = machine.run(["reg", "query", key, "/v", "MachineGuid", "/reg:64"]);
        return output?.match(/MachineGuid\s+REG_SZ\s+(\S+)/)?.[1] ?? null;
    }
    if (machine.platform === "darwin") {
        const output = machine.run(["ioreg", "-rd1", "-c", "IOPlatformExpertDevice"]);
        return output?.match(/"IOPlatformUUID"\s*=\s*"([^"]+)"/)?.[1] ?? null;
    }
    const file =
        machine.readFile("/etc/machine-id") ?? machine.readFile("/var/lib/dbus/machine-id");
    return file?.trim() || null;
}

export function fingerprint(machine: Machine = thisMachine()): string {
    const id = machineId(machine);
    // Without it every such laptop would share a fingerprint.
    if (!id) throw new Error("Couldn't read this computer's identity, so it can't be activated.");
    return createHash("sha256").update(`${FINGERPRINT_SALT}:${id}`).digest("hex");
}

function operatingSystem(machine: Machine) {
    if (machine.platform === "win32") {
        return { os: "windows", osName: machine.version, osVersion: machine.release } as const;
    }
    if (machine.platform === "darwin") {
        // `release` is the Darwin kernel's number, not the macOS one.
        const product = machine.run(["sw_vers", "-productVersion"])?.trim() ?? "";
        return { os: "macos", osName: `macOS ${product}`, osVersion: product } as const;
    }
    if (machine.platform === "linux") {
        const file = machine.readFile("/etc/os-release") ?? "";
        const field = (name: string) => file.match(new RegExp(`^${name}="?([^"\n]*)"?$`, "m"))?.[1];
        return {
            os: "linux",
            osName: field("PRETTY_NAME") ?? "Linux",
            osVersion: field("VERSION_ID") ?? machine.release,
        } as const;
    }
    return { os: "other", osName: machine.platform, osVersion: machine.release } as const;
}

export function collectDeviceProfile(
    { dataDir, consoleVersion }: { dataDir: string; consoleVersion: string },
    machine: Machine = thisMachine(),
): DeviceProfile {
    const short = (text: string) => text.trim().slice(0, 200);
    const system = operatingSystem(machine);

    return deviceProfileSchema.parse({
        deviceName: short(machine.hostname),
        os: system.os,
        osName: short(system.osName),
        osVersion: short(system.osVersion),
        arch: machine.arch,
        cpuModel: short(machine.cpus[0]?.model ?? "Unknown"),
        cpuCores: machine.cpus.length,
        totalMemoryBytes: machine.totalMemoryBytes,
        // Where the program keeps its data.
        freeDiskBytes: machine.freeDiskBytes(dataDir),
        consoleVersion,
        fingerprint: fingerprint(machine),
    });
}
