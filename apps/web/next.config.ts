import type { NextConfig } from "next";

const config: NextConfig = {
    // These packages ship TypeScript source.
    transpilePackages: ["@lo-quiz/shared", "@lo-quiz/ui"],
    // Read from disk when a PDF is made, so they must be deployed with that code.
    outputFileTracingIncludes: { "/admin/exercises/**": ["./fonts/*.ttf"] },
    // Results files are the largest thing a form sends (spec §5.4).
    experimental: { serverActions: { bodySizeLimit: "4mb" } },
};

export default config;
