// Where each release's zips are. The names must match scripts/build-console.sh (tested).

const RELEASES = "https://github.com/codepraycode/lo-quiz/releases";

const TARGETS = [
    { id: "windows-x64", label: "Windows", detail: "Windows 10 or newer, 64-bit" },
    { id: "macos-arm64", label: "Mac (Apple chip)", detail: "macOS 12 or newer, M1 and later" },
    { id: "macos-x64", label: "Mac (Intel)", detail: "macOS 12 or newer, Intel processor" },
    { id: "linux-x64", label: "Linux", detail: "64-bit" },
] as const;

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
