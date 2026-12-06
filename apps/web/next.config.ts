import type { NextConfig } from "next";

const config: NextConfig = {
    // The shared package ships TypeScript source.
    transpilePackages: ["@lo-quiz/shared"],
};

export default config;
