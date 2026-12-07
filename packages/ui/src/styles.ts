// The building blocks of every screen, as class names. Plain strings, so a learner can see
// exactly what a button is made of. Written out in full so Tailwind can find them.

const BASE_BUTTON =
    "inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition duration-150 active:translate-y-px disabled:pointer-events-none disabled:shadow-none";

const BUTTON_LOOKS = {
    /** The one thing a screen is for. */
    primary: "bg-gold text-night shadow-glow hover:brightness-105 active:brightness-95",
    /** Everything else. */
    soft: "border border-white/10 bg-white/[0.07] text-white hover:bg-white/[0.12] disabled:opacity-45",
    /** Quiet, for links that act like buttons. */
    ghost: "text-mist hover:bg-white/[0.07] hover:text-white disabled:opacity-45",
    /** Takes something away for good. */
    danger: "border border-coral/40 bg-coral/10 text-coral hover:bg-coral/20 disabled:opacity-45",
} as const;

const BUTTON_SIZES = {
    sm: "px-3 py-1.5 text-sm",
    md: "px-4 py-2.5",
    lg: "px-6 py-4 text-lg",
} as const;

export type ButtonLook = keyof typeof BUTTON_LOOKS;
export type ButtonSize = keyof typeof BUTTON_SIZES;

/** Class names for a button, or for a link that should look like one. */
export const button = (look: ButtonLook = "soft", size: ButtonSize = "md") =>
    `${BASE_BUTTON} ${BUTTON_LOOKS[look]} ${BUTTON_SIZES[size]}`;

/** A sheet lying above the page. */
export const CARD = "rounded-2xl border border-white/10 bg-surface shadow-card";
/** A sheet on a sheet: a row in a list, a stat in a panel. */
export const INSET = "rounded-xl border border-white/[0.06] bg-white/[0.04]";

/** A text box. */
export const FIELD =
    "w-full rounded-xl border border-white/15 bg-night/70 px-3.5 py-2.5 text-white placeholder:text-mist/60 transition focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/30 disabled:opacity-50";
/** The words above a text box. */
export const LABEL = "block space-y-1.5 text-sm font-medium text-mist";

/** A small tag: a status, a count. */
export const CHIP =
    "inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.07] px-2.5 py-0.5 text-xs font-semibold text-mist";

/** The small capitals above a heading. */
export const EYEBROW = "text-xs font-semibold uppercase tracking-[0.18em] text-gold";

/** A message that needs attention: a problem, or what to do next. */
export const NOTICE_BAD = "rounded-xl border border-coral/40 bg-coral/10 px-4 py-3 text-coral";
export const NOTICE_WARN = "rounded-xl border border-gold/40 bg-gold/10 px-4 py-3 text-gold";
export const NOTICE_GOOD = "rounded-xl border border-mint/40 bg-mint/10 px-4 py-3 text-mint";
