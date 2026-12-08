import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { consoleDownloads, systemOf } from "../console-downloads";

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

describe("the computer being used", () => {
    test.each([
        ["Mozilla/5.0 (X11; Ubuntu; Linux x86_64; rv:140.0) Gecko/20100101 Firefox/140.0", "linux"],
        ["Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/140.0", "windows"],
        ["Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari/605.1.15", "mac"],
        ["Mozilla/5.0 (Linux; Android 14) Chrome/140.0 Mobile", null],
        ["Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)", null],
        [null, null],
    ])("is read from %p", (userAgent, system) => {
        expect(systemOf(userAgent)).toBe(system as ReturnType<typeof systemOf>);
    });
});
