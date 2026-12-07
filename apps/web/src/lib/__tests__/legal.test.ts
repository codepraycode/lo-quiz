import { describe, expect, test } from "bun:test";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { CONTACT_URL, LEGAL_LINKS, LEGAL_UPDATED, REGULATOR } from "../legal";

const app = join(import.meta.dir, "..", "..", "app");
const pageOf = (href: string) => join(app, href, "page.tsx");

describe("the legal pages", () => {
    test("every link in the foot of the pages goes to a page that exists", () => {
        for (const link of LEGAL_LINKS) expect(existsSync(pageOf(link.href))).toBe(true);
    });

    test("have no two links to the same page", () => {
        const hrefs = LEGAL_LINKS.map((link) => link.href);
        expect(new Set(hrefs).size).toBe(hrefs.length);
    });

    test("name where to reach us and the regulator with whole web addresses", () => {
        expect(new URL(CONTACT_URL).protocol).toBe("https:");
        expect(new URL(REGULATOR.url).protocol).toBe("https:");
    });

    test("give a date that matches the one shown", () => {
        const shown = new Date(`${LEGAL_UPDATED.iso}T00:00:00Z`).toLocaleDateString("en-GB", {
            day: "numeric",
            month: "long",
            year: "numeric",
            timeZone: "UTC",
        });
        expect(shown).toBe(LEGAL_UPDATED.text);
    });

    test("have no unfinished wording left in", () => {
        for (const link of LEGAL_LINKS) {
            const text = readFileSync(pageOf(link.href), "utf8");
            for (const unfinished of [
                "TODO",
                "TBD",
                "lorem",
                "[email",
                "[address",
                "example.com",
            ]) {
                expect(text.toLowerCase()).not.toContain(unfinished.toLowerCase());
            }
        }
    });

    test("each page has its own title and share card", () => {
        for (const link of LEGAL_LINKS) {
            const text = readFileSync(pageOf(link.href), "utf8");
            expect(text).toContain("title:");
            expect(text).toContain(`path: "${link.href}"`);
        }
    });

    test("keep the promises the product makes: groups only on the TV, nothing sold", () => {
        const privacy = readFileSync(pageOf("/privacy"), "utf8");
        expect(privacy).toContain("group scores only");
        expect(privacy).toContain("never");
        expect(privacy.toLowerCase()).toContain("no ads, no analytics and no tracking");
    });
});
