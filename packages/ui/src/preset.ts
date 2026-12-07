// The Lo! Quiz look, as a Tailwind preset. Both apps use it, so a phone, the TV and the
// cloud pages feel like one product. Colours, depth and type live in `tokens.ts`.
import type { Config } from "tailwindcss";
import plugin from "tailwindcss/plugin";
import { colors, fonts, shadows } from "../../shared/src/tokens";

/** Rays of morning light fanning up from the bottom edge: the "Lo!" of the name. */
const RAYS =
    "repeating-conic-gradient(from -90deg at 50% 100%, rgb(255 255 255 / 0.09) 0deg 5deg, transparent 5deg 10deg)";

export const preset = {
    content: [],
    theme: {
        extend: {
            colors,
            fontFamily: fonts,
            boxShadow: shadows,
            backgroundImage: {
                // The stage: royal indigo with a gold dawn along the bottom, and light rays.
                dawn: `radial-gradient(90% 55% at 50% 118%, rgb(246 185 43 / 0.6), transparent 70%), ${RAYS}, linear-gradient(180deg, #190F63 0%, #2F1FA0 62%, #4B36D6 100%)`,
                // A quieter dawn for the TV, whose rays stay out of the way of the text.
                dusk: "radial-gradient(70% 40% at 50% 125%, rgb(246 185 43 / 0.35), transparent 70%), linear-gradient(180deg, #190F63 0%, #2F1FA0 100%)",
                // Daylight pages: paper with two soft pools of colour.
                wash: "radial-gradient(48rem 28rem at 105% -12%, rgb(246 185 43 / 0.22), transparent 60%), radial-gradient(40rem 26rem at -10% -8%, rgb(75 54 214 / 0.10), transparent 60%)",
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
