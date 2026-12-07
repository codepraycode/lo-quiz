import { describe, expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { ScriptureHint, ScriptureText, ScriptureVerse } from "../Scripture";

describe("ScriptureText", () => {
    test("shows a recognised reference as a chip in its tidy form", () => {
        const html = renderToStaticMarkup(<ScriptureText text="1 cor 13:4-7" />);
        expect(html).toContain("1 Corinthians 13:4–7");
        expect(html).toContain("rounded-full");
    });

    test("keeps the words around a reference as typed", () => {
        const html = renderToStaticMarkup(<ScriptureText text="Read Psalm 23 together" />);
        expect(html).toContain("Read ");
        expect(html).toContain(" together");
        expect(html).toContain("Psalm 23");
    });

    test("leaves text with no reference without a chip", () => {
        const html = renderToStaticMarkup(<ScriptureText text="Love one another" />);
        expect(html).not.toContain("rounded-full");
        expect(html).toContain("Love one another");
    });

    test("uses gold on the stage tone", () => {
        const html = renderToStaticMarkup(<ScriptureText text="John 3:16" tone="stage" />);
        expect(html).toContain("text-gold");
    });
});

describe("ScriptureVerse", () => {
    test("sets the verse apart as a quotation with its label", () => {
        const html = renderToStaticMarkup(
            <ScriptureVerse text="For God so loved the world (John 3:16)" label="Memory verse" />,
        );
        expect(html).toContain("<blockquote");
        expect(html).toContain("Memory verse");
        expect(html).toContain("John 3:16");
    });
});

describe("ScriptureHint", () => {
    test("says what was recognised", () => {
        const html = renderToStaticMarkup(<ScriptureHint text="rom 8:28" />);
        expect(html).toContain("Recognised:");
        expect(html).toContain("Romans 8:28");
    });

    test("says the text is shown as typed when nothing is recognised", () => {
        const html = renderToStaticMarkup(<ScriptureHint text="the Lord is my shepherd" />);
        expect(html).toContain("Shown as typed");
    });

    test("says nothing for an empty box", () => {
        const html = renderToStaticMarkup(<ScriptureHint text="  " />);
        expect(html).not.toContain("Recognised");
        expect(html).not.toContain("Shown as typed");
    });
});
