// What the web address of this app is, and how it introduces itself when a link is shared.
import type { Metadata } from "next";
import { z } from "zod";

export const SITE_NAME = "Lo! Quiz";
export const SITE_TITLE = "Lo! Quiz: a live group quiz for Sunday School";
export const SITE_DESCRIPTION =
    "A live group quiz for the RCCG YAYA Sunday School. Join with a game PIN, answer on your phone and watch your group climb the standings.";

/** Used when nothing else says where the app lives: the free address in the stack decisions. */
const FALLBACK = "https://loquiz-web.vercel.app";

type Env = Record<string, string | undefined>;

const address = (value: string | undefined) => {
    const parsed = z.url().safeParse(value);
    return parsed.success ? new URL(parsed.data).origin : null;
};

/**
 * The public address, with no path. Link previews need whole addresses, so everything that
 * points at an image or a page is built from this. In order: `NEXT_PUBLIC_SITE_URL` (set it when
 * there is a custom domain), then what Vercel says (the production domain, or the preview's own),
 * then localhost while developing, then the free Vercel address.
 */
export function siteUrl(env: Env = process.env): URL {
    const vercel =
        env.VERCEL_ENV === "production"
            ? env.VERCEL_PROJECT_PRODUCTION_URL
            : (env.VERCEL_URL ?? env.VERCEL_PROJECT_PRODUCTION_URL);
    const found =
        address(env.NEXT_PUBLIC_SITE_URL) ??
        address(vercel ? `https://${vercel}` : undefined) ??
        (env.NODE_ENV === "development" ? "http://localhost:3000" : FALLBACK);
    return new URL(found);
}

/**
 * The share card for a page: the Open Graph tags (Facebook, WhatsApp, LinkedIn, Slack) and the
 * Twitter card, kept together so they never disagree. The picture comes from the
 * `opengraph-image` and `twitter-image` files. A page that sets its own `openGraph` replaces
 * the layout's whole object, so it starts from this and changes only what differs.
 */
export function shareCard(
    page: { path?: string; title?: string; description?: string } = {},
): Pick<Metadata, "openGraph" | "twitter"> {
    const title = page.title ?? SITE_TITLE;
    const description = page.description ?? SITE_DESCRIPTION;
    return {
        openGraph: {
            type: "website",
            siteName: SITE_NAME,
            locale: "en_NG",
            title,
            description,
            ...(page.path ? { url: page.path } : {}),
        },
        twitter: { card: "summary_large_image", title, description },
    };
}
