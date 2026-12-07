/** Design tokens, used by both Tailwind configs (through `packages/ui/src/preset.ts`). */
export const colors = {
    /** The page. */
    night: "#100D1F",
    /** Cards sit one step above the page, and what is on a card sits one step above that. */
    surface: "#181530",
    raised: "#211D40",
    lift: "#2B2650",
    /** Quiet text: readable on every surface above (at least 7:1 on `night`). */
    mist: "#B8B3D4",
    /** The one accent. Used for the main action and for reveal moments. */
    gold: "#FFB547",
    // Answer colours. Always shown together with their letter and shape.
    coral: "#FF7A6B",
    sky: "#5CC8FF",
    violet: "#B794FF",
    mint: "#5EE6A8",
} as const;

export const answerOptions = [
    { label: "A", shape: "▲", color: "coral" },
    { label: "B", shape: "◆", color: "sky" },
    { label: "C", shape: "●", color: "violet" },
    { label: "D", shape: "■", color: "mint" },
] as const;

/** Bundled with the screens (no Google Fonts: the room may be offline). */
export const fonts = {
    display: ["Bricolage Grotesque Variable", "Bricolage Grotesque", "system-ui", "sans-serif"],
    body: ["Inter Variable", "Inter", "system-ui", "sans-serif"],
};

/**
 * Depth. A thin light edge on top and a soft shadow below make a surface look like a sheet
 * lying above the page. The bigger the sheet's job, the larger the shadow.
 */
export const shadows = {
    card: "inset 0 1px 0 0 rgb(255 255 255 / 0.06), 0 10px 30px -14px rgb(0 0 0 / 0.6)",
    raised: "inset 0 1px 0 0 rgb(255 255 255 / 0.08), 0 18px 44px -16px rgb(0 0 0 / 0.7)",
    glow: "inset 0 1px 0 0 rgb(255 255 255 / 0.35), 0 10px 28px -10px rgb(255 181 71 / 0.55)",
} as const;
