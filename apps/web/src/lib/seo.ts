// What search engines may read. Kept apart from the files Next.js reads (`robots.ts`,
// `sitemap.ts`) so one list drives both and a test can check they agree.

/** Pages anyone may find. Each is also in the sitemap. */
export const PUBLIC_PAGES = [
    "/",
    "/join",
    "/guide",
    "/privacy",
    "/privacy/students",
    "/terms",
    "/cookies",
] as const;

/**
 * Not for search results: the admin area, the laptop API, and the private link an admin sends a
 * teacher. The pages themselves also say `noindex`, as a link from elsewhere can still get a
 * page listed even when robots.txt asks crawlers to stay away.
 */
export const PRIVATE_PATHS = ["/admin", "/api", "/submit"] as const;
