import { describe, expect, test } from "bun:test";
import robots from "../../app/robots";
import sitemap from "../../app/sitemap";
import { PRIVATE_PATHS, PUBLIC_PAGES } from "../seo";

const inside = (path: string, prefix: string) => path === prefix || path.startsWith(`${prefix}/`);

describe("search engines", () => {
    test("no public page is inside a private area", () => {
        for (const page of PUBLIC_PAGES) {
            expect(PRIVATE_PATHS.some((prefix) => inside(page, prefix))).toBe(false);
        }
    });

    test("robots.txt keeps crawlers out of every private area and points to the sitemap", () => {
        const { rules, sitemap: map } = robots();
        const rule = Array.isArray(rules) ? rules[0] : rules;
        expect(rule?.disallow).toEqual([...PRIVATE_PATHS]);
        expect(rule?.allow).toBe("/");
        expect(map).toMatch(/^https?:\/\/[^/]+\/sitemap\.xml$/);
    });

    test("the sitemap lists each public page once, with whole addresses", () => {
        const urls = sitemap().map((entry) => entry.url);
        expect(urls).toHaveLength(PUBLIC_PAGES.length);
        expect(new Set(urls).size).toBe(urls.length);
        for (const url of urls) expect(url).toMatch(/^https?:\/\//);
    });
});
