import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { consoleDownloads } from "../console-downloads";

describe("console downloads", () => {
    test("there are none before the first release", () => {
        expect(consoleDownloads("0.0.0")).toBeNull();
    });

    test("link to the zips the release publishes", () => {
        const windows = consoleDownloads("1.2.3")?.files[0];
        expect(windows?.url).toBe(
            "https://github.com/codepraycode/lo-quiz/releases/download/v1.2.3/lo-quiz-1.2.3-windows-x64.zip",
        );
    });

    test("offer exactly what the build script makes", () => {
        const script = readFileSync(
            join(import.meta.dir, "../../../../../scripts/build-console.sh"),
            "utf8",
        );
        const built = [...script.matchAll(/^\s+([a-z0-9-]+):bun-[a-z0-9-]+:/gm)].map((m) => m[1]);
        const offered = consoleDownloads("1.2.3")?.files.map((file) => file.id);
        expect([...(offered ?? [])].sort().join()).toBe([...built].sort().join());
    });
});
