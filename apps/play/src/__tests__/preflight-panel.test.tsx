import { describe, expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { PreflightView } from "../host/PreflightPanel";

const html = (warnings: string[]) => renderToStaticMarkup(<PreflightView warnings={warnings} />);

describe("the dashboard's pre-flight panel", () => {
    test("is silent when all is well", () => {
        expect(html([])).toBe("");
    });

    test("lists each warning under a heading", () => {
        const markup = html(["Only 0.5 GB of disk space is free.", "Not on a network."]);
        expect(markup).toContain("Before you start");
        expect(markup).toContain("Only 0.5 GB of disk space is free.");
        expect(markup).toContain("Not on a network.");
    });
});
