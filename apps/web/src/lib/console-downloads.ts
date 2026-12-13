// Where each release's zips are. The names must match scripts/build-console.sh (tested).

const RELEASES = "https://github.com/codepraycode/lo-quiz/releases";

export type System = "windows" | "mac" | "linux";

const TARGETS = [
    {
        id: "windows-x64",
        system: "windows",
        label: "Windows",
        detail: "Windows 10 or newer, 64-bit",
    },
    {
        id: "macos-arm64",
        system: "mac",
        label: "Mac (Apple chip)",
        detail: "macOS 12 or newer, M1 and later",
    },
    {
        id: "macos-x64",
        system: "mac",
        label: "Mac (Intel)",
        detail: "macOS 12 or newer, Intel processor",
    },
    { id: "linux-x64", system: "linux", label: "Linux", detail: "64-bit" },
] as const;

/**
 * The system a browser says it is on, or null for a phone, a tablet or one we have no build for.
 * A browser can't be relied on to say which kind of Mac, so both are offered.
 */
export function systemOf(userAgent: string | null): System | null {
    if (!userAgent || /Android|iPhone|iPad|CrOS/.test(userAgent)) return null;
    if (userAgent.includes("Windows")) return "windows";
    if (userAgent.includes("Macintosh")) return "mac";
    if (userAgent.includes("Linux")) return "linux";
    return null;
}

/** The downloads of a version, or null before the first release (version 0.0.0). */
export function consoleDownloads(version: string) {
    if (version === "0.0.0") return null;
    return {
        notes: `${RELEASES}/tag/v${version}`,
        files: TARGETS.map((target) => ({
            ...target,
            url: `${RELEASES}/download/v${version}/lo-quiz-${version}-${target.id}.zip`,
        })),
    };
}
