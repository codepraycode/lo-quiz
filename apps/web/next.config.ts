import type { NextConfig } from "next";

const config: NextConfig = {
    // These packages ship TypeScript source.
    transpilePackages: ["@lo-quiz/shared", "@lo-quiz/ui"],
    // Results files are the largest thing a form sends (spec §5.4).
    experimental: { serverActions: { bodySizeLimit: "4mb" } },
};

export default config;
