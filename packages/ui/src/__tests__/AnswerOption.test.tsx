import { describe, expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { AnswerOption } from "../components/AnswerOption";

const html = (props: Parameters<typeof AnswerOption>[0]) =>
    renderToStaticMarkup(<AnswerOption {...props} />);

describe("AnswerOption", () => {
    test.each([
        [0, "A", "▲", "bg-coral"],
        [1, "B", "◆", "bg-sky"],
        [2, "C", "●", "bg-violet"],
        [3, "D", "■", "bg-mint"],
    ])("option %i has letter %s, shape %s and its colour", (index, letter, shape, colour) => {
        const out = html({ index, text: "Noah" });

        for (const part of [`>${letter}<`, shape, colour, "Noah"]) expect(out).toContain(part);
    });

    test("is a button only where it can be tapped", () => {
        expect(html({ index: 0, text: "x", onSelect: () => {} })).toStartWith("<button");
        expect(html({ index: 0, text: "x" })).toStartWith("<div");
    });

    test("says its mark in words, not only in colour", () => {
        expect(html({ index: 0, text: "x", mark: "correct" })).toContain("correct answer");
        expect(html({ index: 0, text: "x", mark: "chosen" })).toContain("your answer");
    });

    test("there is no fifth option", () => {
        expect(html({ index: 4, text: "x" })).toBe("");
    });
});
