/** Design tokens, used by both Tailwind configs. */
export const colors = {
    night: "#100D1F",
    /** Kept for reveal moments. */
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
