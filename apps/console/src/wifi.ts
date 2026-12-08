// The name of the Wi-Fi the laptop is on (spec §4.2), so the host needn't type it. Best effort:
// a laptop on a cable has none, and some systems keep it from programs. Then the host types it.

import { wifiQrText } from "@lo-quiz/shared";
import type { Settings } from "./store";

const TIMEOUT_MS = 3000;

/** Runs a command and returns what it printed. */
type Run = (command: string[]) => Promise<string>;

const run: Run = async (command) => {
    const child = Bun.spawn(command, {
        stdin: "ignore",
        stderr: "ignore",
        timeout: TIMEOUT_MS,
        env: { ...process.env, LC_ALL: "C" },
    });
    return new Response(child.stdout).text();
};

const SOURCES: Partial<
    Record<NodeJS.Platform, { commands: string[][]; parse: (output: string) => string | undefined }>
> = {
    linux: {
        commands: [["nmcli", "-t", "-f", "active,ssid", "dev", "wifi", "list", "--rescan", "no"]],
        // nmcli puts a backslash before a colon or a backslash in a name.
        parse: (output) => /^yes:(.+)$/m.exec(output)?.[1]?.replace(/\\(.)/g, "$1"),
    },
    win32: {
        commands: [["netsh", "wlan", "show", "interfaces"]],
        // Anchored, so the BSSID line isn't taken for it.
        parse: (output) => /^\s*SSID\s*:(.*)$/m.exec(output)?.[1],
    },
    darwin: {
        // The Wi-Fi is en0 on nearly every Mac, and en1 on a few.
        commands: [
            ["ipconfig", "getsummary", "en0"],
            ["ipconfig", "getsummary", "en1"],
        ],
        parse: (output) => {
            const name = /^\s*SSID\s*:(.*)$/m.exec(output)?.[1];
            return name?.includes("<redacted>") ? undefined : name;
        },
    },
};

export async function readWifiName(os = process.platform, exec = run): Promise<string | null> {
    const source = SOURCES[os];
    for (const command of source?.commands ?? []) {
        try {
            const name = source?.parse(await exec(command))?.trim();
            // The longest name the dashboard takes.
            if (name) return name.slice(0, 32);
        } catch {
            // The command isn't on this laptop.
        }
    }
    return null;
}

/**
 * Takes up a newly found network's name. While the laptop stays on one network, a name the host
 * typed over it is kept. True if the name shown has changed.
 */
export function rememberWifi(settings: Settings, found: string | null): boolean {
    if (found === null || found === settings.get("detectedWifiName")) return false;
    settings.set("detectedWifiName", found);
    settings.set("wifiName", found);
    // The password was the other network's.
    settings.set("wifiKey", "");
    return true;
}

/** What the TV's joining code needs: "" for no code, "open", or "wpa:" and the password. */
export function wifiKey(
    before: { wifiName: string; key: string },
    next: { wifiName: string; password?: string; open?: boolean },
): string {
    if (next.open) return "open";
    if (next.password !== undefined) return next.password ? `wpa:${next.password}` : "";
    return next.wifiName === before.wifiName ? before.key : "";
}

export function wifiQr(settings: Settings): string | undefined {
    const name = settings.get("wifiName");
    const key = settings.get("wifiKey");
    if (!name || !key) return undefined;
    return wifiQrText(name, key === "open" ? null : key.slice("wpa:".length));
}
