import { describe, expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { LEGAL_LINKS } from "@/lib/legal";
import { SiteNotFound } from "../NotFound";

describe("the public not-found page", () => {
    const page = renderToStaticMarkup(<SiteNotFound />);

    test("says what happened in plain words", () => {
        expect(page).toContain("We can&#x27;t find that page");
        expect(page).toContain("404");
    });

    test("gives the ways on: home, joining a quiz, and host sign in", () => {
        for (const href of ['href="/"', 'href="/join"', 'href="/admin"']) {
            expect(page).toContain(href);
        }
    });

    test("keeps the legal links in the foot, like every page", () => {
        for (const link of LEGAL_LINKS) expect(page).toContain(`href="${link.href}"`);
    });
});
