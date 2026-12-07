/**
 * Design tokens, used by both Tailwind configs (through `packages/ui/src/preset.ts`).
 *
 * The look comes from the two logos the quiz is made for: the RCCG seal (deep indigo, leaf green,
 * a red ring) and the YAYA crest (gold laurel). Daylight pages are warm paper with indigo ink;
 * the "stage" (home page hero, TV, phone headers) is royal indigo with a gold dawn behind it.
 */
export const colors = {
    /** The page: warm paper, never pure white. Cards on it are white. */
    paper: "#FBF6EA",
    /** A step down from a card: wells, rows and inputs. */
    sand: "#F3ECDA",
    /** Text. A very dark indigo, so the page never feels black and white. */
    ink: "#1B1446",
    /** Quiet text (at least 5:1 on paper and on white). */
    mist: "#5D5784",
    /** The stage: the RCCG seal's indigo, in three depths. */
    royal: { DEFAULT: "#2F1FA0", deep: "#190F63", bright: "#4B36D6" },
    /** Gold: fills and highlights. The darker `goldink` is for gold text on paper. */
    gold: "#F6B92B",
    goldink: "#9A6200",
    /** Right, and good news. `leaf` fills; `leafink` is text on paper. */
    leaf: "#14A056",
    leafink: "#0C7A41",
    /** Wrong, and problems. `ember` fills; `emberink` is text on paper. */
    ember: "#E5483F",
    emberink: "#C22F2A",
    // Answer colours. Always shown together with their letter and shape.
    ruby: "#EE5A5A",
    iris: "#6C4CF0",
    marigold: "#F6B92B",
    emerald: "#1FB574",
} as const;

/**
 * The shapes and order are fixed by the spec (§2.2). `ink` is the colour of the shape on its tile,
 * chosen so each pair reads clearly.
 */
export const answerOptions = [
    { label: "A", shape: "▲", color: "ruby", ink: "text-white" },
    { label: "B", shape: "◆", color: "iris", ink: "text-white" },
    { label: "C", shape: "●", color: "marigold", ink: "text-ink" },
    { label: "D", shape: "■", color: "emerald", ink: "text-white" },
] as const;

/** Bundled with the screens (no Google Fonts: the room may be offline). */
export const fonts = {
    display: ["Bricolage Grotesque Variable", "Bricolage Grotesque", "system-ui", "sans-serif"],
    body: ["Inter Variable", "Inter", "system-ui", "sans-serif"],
};

/** Depth: a card is a sheet of paper lying on the page. The bigger its job, the longer its shadow. */
export const shadows = {
    card: "0 1px 0 0 rgb(27 20 70 / 0.04), 0 10px 28px -14px rgb(27 20 70 / 0.22)",
    raised: "0 2px 0 0 rgb(27 20 70 / 0.04), 0 22px 48px -18px rgb(27 20 70 / 0.35)",
    glow: "0 10px 24px -10px rgb(246 185 43 / 0.8)",
} as const;
