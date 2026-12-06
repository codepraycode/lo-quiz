import { describe, expect, test } from "bun:test";
import { findAttribution } from "../attribution";

describe("findAttribution", () => {
    test.each([
        "Co-Authored-By: Claude <noreply@anthropic.com>",
        "co-authored-by: GitHub Copilot <x@github.com>",
        "Generated with [Claude Code](https://claude.com)",
        "Claude-Session: https://claude.ai/code/abc",
    ])("flags %s", (line) => {
        expect(findAttribution(`feat: thing\n\n${line}`)).toEqual([line]);
    });

    test("allows human co-authors and ordinary mentions", () => {
        const message =
            "docs: explain CLAUDE.md\n\nCo-Authored-By: Aisha Bello <aisha@example.com>";
        expect(findAttribution(message)).toEqual([]);
    });
});
