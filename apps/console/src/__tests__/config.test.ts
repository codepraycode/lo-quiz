import { describe, expect, test } from "bun:test";
import { defaultDataDir, loadConfig } from "../config";

describe("config", () => {
    test("has working defaults", () => {
        expect(loadConfig({})).toMatchObject({ cloudUrl: "http://localhost:3000", port: 4747 });
    });

    test("a release has its cloud built in, and the environment still wins", () => {
        const built = "https://quiz.example.com";
        expect(loadConfig({}, built).cloudUrl).toBe(built);
        const own = { LOQUIZ_CLOUD_URL: "https://other.example.com" };
        expect(loadConfig(own, built).cloudUrl).toBe("https://other.example.com");
    });

    test("rejects a bad port", () => {
        expect(() => loadConfig({ LOQUIZ_PORT: "abc" })).toThrow();
    });

    test("uses the OS app-data folder", () => {
        expect(defaultDataDir("linux", "/home/a", {})).toBe("/home/a/.local/share/lo-quiz");
        expect(defaultDataDir("darwin", "/Users/a", {})).toBe(
            "/Users/a/Library/Application Support/LoQuiz",
        );
    });
});
