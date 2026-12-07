import { describe, expect, test } from "bun:test";
import { shareCard, siteUrl } from "../site";

describe("siteUrl", () => {
    test("prefers the address that was set on purpose, and drops any path", () => {
        const url = siteUrl({
            NEXT_PUBLIC_SITE_URL: "https://quiz.example.org/some/page",
            VERCEL_PROJECT_PRODUCTION_URL: "loquiz-web.vercel.app",
        });
        expect(url.href).toBe("https://quiz.example.org/");
    });

    test("uses the production domain on Vercel, and a preview's own address otherwise", () => {
        const vercel = {
            VERCEL_PROJECT_PRODUCTION_URL: "loquiz-web.vercel.app",
            VERCEL_URL: "loquiz-web-git-feature.vercel.app",
        };
        expect(siteUrl({ ...vercel, VERCEL_ENV: "production" }).host).toBe("loquiz-web.vercel.app");
        expect(siteUrl({ ...vercel, VERCEL_ENV: "preview" }).host).toBe(
            "loquiz-web-git-feature.vercel.app",
        );
    });

    test("is localhost while developing and the free Vercel address otherwise", () => {
        expect(siteUrl({ NODE_ENV: "development" }).href).toBe("http://localhost:3000/");
        expect(siteUrl({ NODE_ENV: "production" }).href).toBe("https://loquiz-web.vercel.app/");
    });

    test("ignores an address that is not one", () => {
        expect(siteUrl({ NEXT_PUBLIC_SITE_URL: "not a url", NODE_ENV: "production" }).host).toBe(
            "loquiz-web.vercel.app",
        );
    });
});

describe("shareCard", () => {
    test("gives Open Graph and Twitter the same words", () => {
        const { openGraph, twitter } = shareCard({ title: "Join", description: "Find your quiz" });
        expect(openGraph).toMatchObject({ title: "Join", description: "Find your quiz" });
        expect(twitter).toMatchObject({ card: "summary_large_image", title: "Join" });
    });

    test("only names a page address when it is given one", () => {
        expect(shareCard().openGraph).not.toHaveProperty("url");
        expect(shareCard({ path: "/join" }).openGraph).toMatchObject({ url: "/join" });
    });
});
