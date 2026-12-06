import type { Config } from "tailwindcss";
import { colors, fonts } from "../../packages/shared/src/tokens";

export default {
    content: ["./src/**/*.{ts,tsx}"],
    theme: { extend: { colors, fontFamily: fonts } },
} satisfies Config;
