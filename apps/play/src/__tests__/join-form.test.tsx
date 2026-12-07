import { describe, expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { JoinForm, joinProblem } from "../player/JoinForm";
import { strings } from "../strings";

const NAME = "Ada Obi";
const PHONE = "08030001001";

describe("joinProblem", () => {
    test("lets a student in who gave a name and number and agreed", () => {
        expect(joinProblem(NAME, PHONE, true)).toBeNull();
    });

    test("does not let anyone in until they have agreed", () => {
        expect(joinProblem(NAME, PHONE, false)).toBe(strings.agreeNeeded);
    });

    test("asks for the name and number first, then the agreement", () => {
        expect(joinProblem("", PHONE, false)).toBe(strings.errors.invalid_name);
        expect(joinProblem(NAME, "123", false)).toBe(strings.errors.invalid_phone);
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

    test("tells under 18s a parent or guardian must be happy for them to take part", () => {
        expect(strings.agreePoints.join(" ")).toContain("under 18");
        expect(strings.agreePoints.join(" ")).toContain("parent or guardian");
    });
});
