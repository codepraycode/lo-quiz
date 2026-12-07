import type { NextConfig } from "next";

const config: NextConfig = {
    // These packages ship TypeScript source.
    transpilePackages: ["@lo-quiz/shared", "@lo-quiz/ui"],
};

export default config;
