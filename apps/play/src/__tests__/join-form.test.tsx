import { describe, expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { JoinForm, joinProblem } from "../player/JoinForm";
import { strings } from "../strings";

const NAME = "Ada Obi";
const PHONE = "08030001001";

describe("joinProblem", () => {
    test("lets a student in who gave a name and number, is 18 or older and agreed", () => {
        expect(joinProblem(NAME, PHONE, true, true)).toBeNull();
    });

    test("does not let anyone in until they say they are 18 or older", () => {
        expect(joinProblem(NAME, PHONE, false, true)).toBe(strings.adultNeeded);
    });

    test("does not let anyone in until they have agreed", () => {
        expect(joinProblem(NAME, PHONE, true, false)).toBe(strings.agreeNeeded);
    });

    test("asks for the name and number first, then age, then the agreement", () => {
        expect(joinProblem("", PHONE, false, false)).toBe(strings.errors.invalid_name);
        expect(joinProblem(NAME, "123", false, false)).toBe(strings.errors.invalid_phone);
        expect(joinProblem(NAME, PHONE, false, false)).toBe(strings.adultNeeded);
    });
});

describe("JoinForm", () => {
    const out = renderToStaticMarkup(<JoinForm onJoin={async () => null} />);

    test("starts with the agreement not ticked, so nobody agrees by accident", () => {
        expect(out).toContain('type="checkbox"');
        expect(out).toContain('name="agree"');
        expect(out).not.toContain('checked=""');
        expect(out).toContain(strings.agreeLabel);
    });

    test("spells out what is being agreed to on the phone, with no link needed", () => {
        expect(out).toContain(strings.agreeMore);
        for (const point of strings.agreePoints) {
            // The words are escaped in the markup, so compare the start of each point.
            expect(out).toContain(point.slice(0, 20).replace(/'/g, "&#x27;"));
        }
    });

    test("asks students to confirm they are 18 or older, with its own tick-box", () => {
        expect(out).toContain('name="adult"');
        expect(out).toContain(strings.adultLabel);
    });

    test("no longer says a parent's OK is enough: the points are for adults", () => {
        expect(strings.agreePoints.join(" ")).not.toContain("parent or guardian");
    });
});
