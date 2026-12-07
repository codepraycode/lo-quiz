// The Lo! Quiz look, as a Tailwind preset. Both apps use it, so a phone, the TV and the
// cloud pages feel like one product. Colours, depth and type live in `tokens.ts`.

import type { Config } from "tailwindcss";
import plugin from "tailwindcss/plugin";
import { colors, fonts, shadows } from "../../shared/src/tokens";

export const preset = {
    content: [],
    theme: {
        extend: {
            colors,
            fontFamily: fonts,
            boxShadow: shadows,
            backgroundImage: {
                // Two soft pools of light on the night sky. Fixed, so it never repaints on scroll.
                aurora: "radial-gradient(60rem 36rem at 12% -8%, rgb(124 92 255 / 0.22), transparent 60%), radial-gradient(48rem 30rem at 100% 0%, rgb(255 181 71 / 0.10), transparent 55%)",
                sheen: "linear-gradient(180deg, rgb(255 255 255 / 0.05), rgb(255 255 255 / 0))",
                gold: "linear-gradient(180deg, #FFC468 0%, #FFB547 55%, #F5A02B 100%)",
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
                ":root": { colorScheme: "dark" },
                body: {
                    backgroundColor: colors.night,
                    color: "#fff",
                    fontFamily: fonts.body
                        .map((name) => (name.includes(" ") ? `"${name}"` : name))
                        .join(", "),
                    "-webkit-font-smoothing": "antialiased",
                    "-webkit-tap-highlight-color": "transparent",
                },
                "::selection": { backgroundColor: "rgb(255 181 71 / 0.35)" },
                // One focus ring for everything a keyboard can reach.
                ":focus-visible": {
                    outline: `2px solid ${colors.gold}`,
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
