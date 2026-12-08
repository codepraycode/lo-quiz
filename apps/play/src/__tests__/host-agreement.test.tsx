import { describe, expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { HostAgreement } from "../host/HostAgreement";
import { strings } from "../strings";

describe("host agreement", () => {
    const render = (agreed: boolean) =>
        renderToStaticMarkup(<HostAgreement agreed={agreed} onChange={() => {}} />);

    test("every point is written on the screen, as there may be no internet", () => {
        const html = render(false);
        expect(strings.dashboard.agreePoints.length).toBeGreaterThan(0);
        for (const point of strings.dashboard.agreePoints) {
            expect(html).toContain(point.replaceAll("'", "&#x27;"));
        }
    });

    test("starts unticked and shows the tick", () => {
        expect(render(false)).not.toContain('checked=""');
        expect(render(true)).toContain('checked=""');
    });
});
