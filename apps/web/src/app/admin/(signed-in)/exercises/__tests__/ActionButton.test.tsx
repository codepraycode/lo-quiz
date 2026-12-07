import { describe, expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { ActionButton } from "../ActionButton";

const done = async () => null;

describe("ActionButton", () => {
    test("with words, shows the words", () => {
        const html = renderToStaticMarkup(<ActionButton action={done}>Mark ready</ActionButton>);
        expect(html).toContain("Mark ready");
        expect(html).not.toContain("<svg");
    });

    test("as an icon, is named for screen readers and on hover, and draws no words", () => {
        const html = renderToStaticMarkup(
            <ActionButton action={done} icon="check" look="yes" label="Approve">
                Approve
            </ActionButton>,
        );
        expect(html).toContain('aria-label="Approve"');
        expect(html).toContain('title="Approve"');
        expect(html).toContain("<svg");
        expect(html).not.toContain(">Approve<");
    });
});
