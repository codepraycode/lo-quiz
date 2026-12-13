import { describe, expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import NotFound from "@/app/not-found";
import { LEGAL_LINKS } from "@/lib/legal";

describe("the public not-found page", () => {
    const page = renderToStaticMarkup(<NotFound />);

    test("says what happened", () => {
        expect(page).toContain("Page not found");
    });

    test("gives the ways on: joining a quiz and the home page", () => {
        expect(page).toContain('href="/join"');
        expect(page).toContain('href="/"');
    });

    test("keeps the legal links in the foot, like every page", () => {
        for (const link of LEGAL_LINKS) expect(page).toContain(`href="${link.href}"`);
    });
});
