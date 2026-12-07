import { describe, expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { Collapsible } from "../Collapsible";

const panel = (defaultOpen?: boolean) =>
    renderToStaticMarkup(
        <Collapsible title="Participants" hint={0} defaultOpen={defaultOpen}>
            <p>Nobody yet</p>
        </Collapsible>,
    );

describe("Collapsible", () => {
    test("has a button that says whether it is open, and the hint beside the title", () => {
        const out = panel(false);

        expect(out).toContain('aria-expanded="false"');
        expect(out).toContain("Participants");
        // A count of 0 is still shown.
        expect(out).toContain(">0<");
    });

    test("starts open only when asked", () => {
        expect(panel(true)).toContain('aria-expanded="true"');
        expect(panel(true)).not.toContain('class="hidden border-t');
        expect(panel(false)).toContain('class="hidden border-t');
    });

    test("is always shown from laptop width up, closed or not", () => {
        expect(panel(false)).toContain("lg:block");
    });

    test("keeps its content in the page so a form inside keeps what was typed", () => {
        expect(panel(false)).toContain("Nobody yet");
    });
});
