import type { Config } from "tailwindcss";
import { colors, fonts } from "../../packages/shared/src/tokens";

export default {
    content: ["./index.html", "./src/**/*.{ts,tsx}", "../../packages/ui/src/**/*.tsx"],
    theme: { extend: { colors, fontFamily: fonts } },
} satisfies Config;
