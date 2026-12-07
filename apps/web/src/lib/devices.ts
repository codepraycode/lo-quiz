// How the devices page reads a stored laptop.
import { deviceProfileSchema } from "@lo-quiz/shared";

const profileSchema = deviceProfileSchema.omit({ fingerprint: true }).partial();

const gigabytes = (bytes: number) => `${(bytes / 1024 ** 3).toFixed(1)} GB`;

/** One line each about the machine. Anything missing is left out. */
export function describeProfile(stored: unknown): string[] {
    const parsed = profileSchema.safeParse(stored);
    if (!parsed.success) return [];
    const p = parsed.data;

    return [
        [p.osName, p.arch].filter(Boolean).join(" · "),
        [p.cpuModel, p.cpuCores !== undefined && `${p.cpuCores} cores`].filter(Boolean).join(" · "),
        [
            p.totalMemoryBytes !== undefined && `${gigabytes(p.totalMemoryBytes)} memory`,
            p.freeDiskBytes !== undefined && `${gigabytes(p.freeDiskBytes)} free at activation`,
        ]
            .filter(Boolean)
            .join(" · "),
    ].filter(Boolean);
}

const timeFormat = new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Africa/Lagos",
});
export const showTime = (iso: string) => timeFormat.format(new Date(iso));
