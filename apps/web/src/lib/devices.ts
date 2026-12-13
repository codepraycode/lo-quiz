// How the devices page reads a stored laptop.
import { deviceProfileSchema } from "@lo-quiz/shared";
import type { System } from "./console-downloads";

const profileSchema = deviceProfileSchema.omit({ fingerprint: true }).partial();

const gigabytes = (bytes: number) => `${(bytes / 1024 ** 3).toFixed(1)} GB`;

const timeFormat = new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Africa/Lagos",
});
export const showTime = (iso: string) => timeFormat.format(new Date(iso));

/** Which logo to draw: the laptop's system, or null if it said none we know. */
export function systemOfProfile(stored: unknown): System | null {
    const os = profileSchema.safeParse(stored).data?.os;
    return os === "windows" ? "windows" : os === "macos" ? "mac" : os === "linux" ? "linux" : null;
}

export type Detail = { label: string; value: string };

type Row = {
    console_version: string | null;
    created_at: string;
    last_seen_at: string | null;
    /** Only its start is shown: enough to tell computers apart. */
    fingerprint_hash: string;
};

/** Everything the laptop told the cloud about itself. Anything missing is left out. */
export function deviceDetails(stored: unknown, row: Row): Detail[] {
    const p = profileSchema.safeParse(stored).data ?? {};
    const details: (Detail | false | undefined | "")[] = [
        p.deviceName && { label: "Computer name", value: p.deviceName },
        p.osName && { label: "System", value: [p.osName, p.osVersion].filter(Boolean).join(" ") },
        p.arch && { label: "Architecture", value: p.arch },
        p.cpuModel && { label: "Processor", value: p.cpuModel },
        p.cpuCores !== undefined && { label: "Cores", value: String(p.cpuCores) },
        p.totalMemoryBytes !== undefined && {
            label: "Memory",
            value: gigabytes(p.totalMemoryBytes),
        },
        p.freeDiskBytes !== undefined && {
            label: "Free disk at activation",
            value: gigabytes(p.freeDiskBytes),
        },
        { label: "Lo! Quiz version", value: row.console_version ?? p.consoleVersion ?? "unknown" },
        { label: "Activated", value: showTime(row.created_at) },
        {
            label: "Last seen",
            value: row.last_seen_at ? showTime(row.last_seen_at) : "never",
        },
        { label: "Machine ID", value: row.fingerprint_hash.slice(0, 12) },
    ];
    return details.filter((detail) => !!detail);
}
