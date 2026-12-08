// What the status check tells laptops (spec §5.2). Change these in the commit that releases
// the console. Raising `minimum` stops older laptops using the cloud, so do it rarely.
export const CONSOLE_VERSIONS = {
    latest: "0.1.1",
    minimum: "0.0.0",
} as const;
