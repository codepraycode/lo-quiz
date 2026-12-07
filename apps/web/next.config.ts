import type { NextConfig } from "next";

const config: NextConfig = {
    // These packages ship TypeScript source.
    transpilePackages: ["@lo-quiz/shared", "@lo-quiz/ui"],
    // Read from disk when a PDF is made, so they must be deployed with that code.
    outputFileTracingIncludes: { "/admin/exercises/**": ["./fonts/*.ttf"] },
    // Always put the page's tags (title, Open Graph, Twitter) in the head. Next only does that for
    // the crawlers it knows by name, and a link-preview checker or chat app it doesn't know would
    // otherwise find them further down the page and show no preview.
    htmlLimitedBots: /.*/,
    // Results files are the largest thing a form sends (spec §5.4).
    experimental: { serverActions: { bodySizeLimit: "4mb" } },
};

export default config;
