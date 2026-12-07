// The Lo! Quiz look, as a Tailwind preset. Both apps use it, so a phone, the TV and the
// cloud pages feel like one product. Colours, depth and type live in `tokens.ts`.
import type { Config } from "tailwindcss";
import plugin from "tailwindcss/plugin";
import { colors, fonts, shadows } from "../../shared/src/tokens";

/** Rays of morning light fanning up from the bottom edge: the "Lo!" of the name. */
const RAYS =
    "repeating-conic-gradient(from -90deg at 50% 100%, rgb(255 255 255 / 0.09) 0deg 5deg, transparent 5deg 10deg)";

/**
 * Film grain: a small tile of noise drawn once by the browser (an SVG filter inside a data
 * address, so no file to download). `rgb` is the speckle colour as 0 to 1 values; `strength`
 * is how visible it is. It gives flat colour a rough, printed-paper feel.
 */
function grain(rgb: [number, number, number], strength: number): string {
    const [r, g, b] = rgb;
    const svg =
        "<svg xmlns='http://www.w3.org/2000/svg' width='200' height='200'>" +
        "<filter id='n' color-interpolation-filters='sRGB'>" +
        "<feTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='2' stitchTiles='stitch'/>" +
        `<feColorMatrix values='0 0 0 0 ${r} 0 0 0 0 ${g} 0 0 0 0 ${b} 0 0 0 ${2 * strength} ${-0.8 * strength}'/>` +
        "</filter><rect width='100%' height='100%' filter='url(#n)'/></svg>";
    return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

/** Dots on a fine grid: a quiet "graph paper" texture. */
const dots = (colour: string) => `radial-gradient(${colour} 1px, transparent 1.6px)`;

// Ink (#1B1446) specks on paper, white specks on the stage.
const INK_GRAIN = grain([0.106, 0.078, 0.275], 0.16);
const LIGHT_GRAIN = grain([1, 1, 1], 0.22);

export const preset = {
    content: [],
    theme: {
        extend: {
            colors,
            fontFamily: fonts,
            boxShadow: shadows,
            backgroundImage: {
                goldleaf: "linear-gradient(180deg, #FFCB55 0%, #F6B92B 100%)",
            },
            keyframes: {
                rise: {
                    from: { opacity: "0", transform: "translateY(10px)" },
                    to: { opacity: "1", transform: "none" },
                },
                pulseDot: {
                    "0%, 100%": { opacity: "1" },
                    "50%": { opacity: "0.35" },
                },
            },
            animation: {
                rise: "rise 0.5s cubic-bezier(0.2, 0.7, 0.2, 1) both",
                "pulse-dot": "pulseDot 1.8s ease-in-out infinite",
            },
        },
    },
    plugins: [
        // The textured backgrounds. Written as utilities (not theme images) so each layer can have
        // its own tile size.
        plugin(({ addUtilities }) => {
            addUtilities({
                // Daylight pages: paper with grain, a dot grid and two soft pools of colour.
                ".bg-wash": {
                    backgroundImage: `${INK_GRAIN}, ${dots("rgb(27 20 70 / 0.07)")}, radial-gradient(48rem 28rem at 105% -12%, rgb(246 185 43 / 0.26), transparent 60%), radial-gradient(40rem 26rem at -10% -8%, rgb(75 54 214 / 0.12), transparent 60%)`,
                    backgroundSize: "200px 200px, 24px 24px, auto, auto",
                },
                // The stage: royal indigo with a gold dawn along the bottom, light rays and grain.
                ".bg-dawn": {
                    backgroundImage: `${LIGHT_GRAIN}, ${dots("rgb(255 255 255 / 0.1)")}, radial-gradient(90% 55% at 50% 118%, rgb(246 185 43 / 0.6), transparent 70%), ${RAYS}, linear-gradient(180deg, #190F63 0%, #2F1FA0 62%, #4B36D6 100%)`,
                    backgroundSize: "200px 200px, 26px 26px, auto, auto, auto",
                },
                // The TV: the same stage, without rays behind the text.
                ".bg-dusk": {
                    backgroundImage: `${LIGHT_GRAIN}, ${dots("rgb(255 255 255 / 0.07)")}, radial-gradient(70% 40% at 50% 125%, rgb(246 185 43 / 0.35), transparent 70%), linear-gradient(180deg, #190F63 0%, #2F1FA0 100%)`,
                    backgroundSize: "200px 200px, 32px 32px, auto, auto",
                },
                // The darkest indigo, for footers and the edge around the TV.
                ".bg-deep": {
                    backgroundColor: colors.royal.deep,
                    backgroundImage: `${LIGHT_GRAIN}, radial-gradient(60% 90% at 15% 0%, rgb(75 54 214 / 0.35), transparent 70%)`,
                    backgroundSize: "200px 200px, auto",
                },
            });
        }),
        plugin(({ addBase }) => {
            addBase({
                ":root": { colorScheme: "light" },
                body: {
                    backgroundColor: colors.paper,
                    color: colors.ink,
                    fontFamily: fonts.body
                        .map((name) => (name.includes(" ") ? `"${name}"` : name))
                        .join(", "),
                    "-webkit-font-smoothing": "antialiased",
                    "-webkit-tap-highlight-color": "transparent",
                },
                "::selection": { backgroundColor: "rgb(246 185 43 / 0.45)" },
                // One focus ring for everything a keyboard can reach.
                ":focus-visible": {
                    outline: `3px solid ${colors.royal.bright}`,
                    outlineOffset: "2px",
                },
                // Thin, cool scrollbars: a violet thumb that turns gold under the pointer.
                "::-webkit-scrollbar": { width: "9px", height: "9px" },
                "::-webkit-scrollbar-track": { background: "transparent" },
                "::-webkit-scrollbar-thumb": {
                    background: `linear-gradient(180deg, ${colors.royal.bright}, ${colors.iris})`,
                    borderRadius: "999px",
                    border: "2px solid transparent",
                    backgroundClip: "padding-box",
                },
                "::-webkit-scrollbar-thumb:hover": {
                    background: `linear-gradient(180deg, ${colors.gold}, ${colors.goldink})`,
                    backgroundClip: "padding-box",
                },
                "::-webkit-scrollbar-corner": { background: "transparent" },
                // Browsers without the rules above (Firefox) get the standard thin bar.
                "@supports not selector(::-webkit-scrollbar)": {
                    "*": {
                        scrollbarWidth: "thin",
                        scrollbarColor: `${colors.royal.bright} transparent`,
                    },
                },
                // Someone who asked for less motion gets none.
                "@media (prefers-reduced-motion: reduce)": {
                    "*, ::before, ::after": {
                        animationDuration: "0.01ms !important",
                        animationIterationCount: "1 !important",
                        transitionDuration: "0.01ms !important",
                    },
                },
            });
        }),
    ],
} satisfies Config;
