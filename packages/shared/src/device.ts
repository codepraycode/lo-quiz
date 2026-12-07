// What a laptop says about itself, and whether it may run Lo! Quiz (spec §5.1).
import { z } from "zod";

const label = z.string().max(200);
const whole = z.int().min(0);

export const deviceProfileSchema = z.object({
    /** The computer's name. An admin can change it later. */
    deviceName: label,
    os: z.enum(["windows", "macos", "linux", "other"]),
    /** For people to read, such as "Windows 11 Pro". */
    osName: label,
    /** For the rules: "10.0.19045" on Windows, "14.2" on macOS. */
    osVersion: label,
    arch: label,
    cpuModel: label,
    cpuCores: whole,
    totalMemoryBytes: whole,
    freeDiskBytes: whole,
    consoleVersion: label,
    /** SHA-256 in hex. The machine's own id never leaves the laptop. */
    fingerprint: z.string().regex(/^[0-9a-f]{64}$/),
});
export type DeviceProfile = z.infer<typeof deviceProfileSchema>;

export const DEVICE_REQUIREMENTS = {
    minimum: { windows: 10, macos: 12, memoryGb: 4, freeDiskGb: 1, cpuCores: 2 },
    recommended: { memoryGb: 8, freeDiskGb: 2 },
} as const;

const GB = 1024 ** 3;
const SIXTY_FOUR_BIT = ["x64", "arm64"];

export type Eligibility = {
    eligible: boolean;
    /** Why it is refused. */
    reasons: string[];
    /** It works, but may struggle. */
    warnings: string[];
};

type Checked = Pick<
    DeviceProfile,
    "os" | "osVersion" | "arch" | "cpuCores" | "totalMemoryBytes" | "freeDiskBytes"
>;

/** The laptop checks this before activating, and the cloud checks it again. */
export function checkEligibility(device: Checked): Eligibility {
    const { minimum, recommended } = DEVICE_REQUIREMENTS;
    const reasons: string[] = [];
    const warnings: string[] = [];

    const major = Number.parseInt(device.osVersion, 10);
    if (device.os === "other") {
        reasons.push("Lo! Quiz runs on Windows, macOS or Linux.");
    } else if (device.os === "windows" && !(major >= minimum.windows)) {
        reasons.push(`Windows ${minimum.windows} or newer is needed.`);
    } else if (device.os === "macos" && !(major >= minimum.macos)) {
        reasons.push(`macOS ${minimum.macos} or newer is needed.`);
    }
    if (!SIXTY_FOUR_BIT.includes(device.arch)) reasons.push("A 64-bit computer is needed.");
    if (device.cpuCores < minimum.cpuCores) {
        reasons.push(`At least ${minimum.cpuCores} processor cores are needed.`);
    }

    // A system reports a little less memory than is fitted (a 4 GB laptop says about 3.8),
    // so round up to whole gigabytes.
    const memory = Math.ceil(device.totalMemoryBytes / GB);
    if (memory < minimum.memoryGb) {
        reasons.push(`At least ${minimum.memoryGb} GB of memory is needed.`);
    } else if (memory < recommended.memoryGb) {
        warnings.push(`${recommended.memoryGb} GB of memory is recommended.`);
    }

    const disk = device.freeDiskBytes / GB;
    if (disk < minimum.freeDiskGb) {
        reasons.push(`Free up disk space: at least ${minimum.freeDiskGb} GB is needed.`);
    } else if (disk < recommended.freeDiskGb) {
        warnings.push(`${recommended.freeDiskGb} GB of free disk space is recommended.`);
    }

    return { eligible: reasons.length === 0, reasons, warnings };
}
