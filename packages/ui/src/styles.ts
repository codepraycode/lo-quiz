// The building blocks of every screen, as class names. Plain strings, so a learner can see
// exactly what a button is made of. Written out in full so Tailwind can find them.
//
// Two kinds of ground: PAPER (warm, light: forms, lists, the host and admin pages) and the STAGE
// (royal indigo: the home page hero, the TV, the top of a phone). Helpers ending in `_ON_STAGE`
// are for the stage.

const BASE_BUTTON =
    "inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition duration-150 active:translate-y-px disabled:pointer-events-none";

const BUTTON_LOOKS = {
    /** The one thing a screen is for. */
    primary:
        "bg-royal text-white shadow-card hover:bg-royal-bright disabled:bg-ink/10 disabled:text-ink/40 disabled:shadow-none",
    /** The one thing, on the stage: gold on indigo. */
    gold: "bg-goldleaf text-ink shadow-glow hover:brightness-105 disabled:bg-white/15 disabled:text-white/50 disabled:shadow-none",
    /** Everything else. */
    soft: "border border-ink/15 bg-white text-ink shadow-card hover:bg-sand disabled:opacity-45",
    /** Quiet, for links that act like buttons. */
    ghost: "text-mist hover:bg-ink/[0.06] hover:text-ink disabled:opacity-45",
    /** A quiet button on the stage. */
    ghostOnStage: "text-white/80 hover:bg-white/10 hover:text-white disabled:opacity-45",
    /** Takes something away for good. */
    danger: "border border-ember/40 bg-ember/10 text-emberink hover:bg-ember/20 disabled:opacity-45",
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

/** A sheet of paper lying on the page. */
export const CARD = "rounded-2xl border border-ink/10 bg-white shadow-card";
const ICON_BUTTON_LOOKS = {
    /** An ordinary action. */
    soft: "border-ink/15 bg-white text-ink hover:border-royal/40 hover:bg-royal/10 hover:text-royal",
    /** Says yes: approve, keep. */
    yes: "border-leaf/40 bg-leaf/10 text-leafink hover:bg-leaf hover:text-white",
    /** Says no: reject, remove. */
    no: "border-ember/35 bg-ember/10 text-emberink hover:bg-ember hover:text-white",
    /** The main action of a row. */
    primary: "border-royal bg-royal text-white hover:bg-royal-bright",
} as const;

export type IconButtonLook = keyof typeof ICON_BUTTON_LOOKS;

/**
 * A square button that holds only an icon, for rows that would otherwise be full of words. It is
 * 40 px square, a comfortable size for a thumb. Always give it an `aria-label` and a `title`.
 */
export const iconButton = (look: IconButtonLook = "soft") =>
    `inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border shadow-card transition duration-150 active:translate-y-px disabled:pointer-events-none disabled:opacity-45 ${ICON_BUTTON_LOOKS[look]}`;

/**
 * A card that is a link or a button, such as an exercise: it lifts toward the pointer, its edge
 * turns royal, and `ActionArrow` inside it lights up. Put `group` classes on nothing else.
 */
export const ACTION_CARD =
    "group flex items-center gap-4 rounded-2xl border border-ink/10 bg-white p-4 shadow-card transition duration-150 hover:-translate-y-0.5 hover:border-royal/50 hover:shadow-raised focus-visible:-translate-y-0.5 focus-visible:border-royal active:translate-y-0 active:shadow-card";

/** A sheet on a sheet: a row in a list, a stat in a panel. */
export const INSET = "rounded-xl border border-ink/[0.07] bg-sand/70";

/**
 * A text box: a soft inset, a border that wakes up under the pointer, and a glow when it has
 * focus (red instead if the value is wrong). Used for every input, select and text area.
 */
export const FIELD =
    "w-full rounded-xl border border-ink/15 bg-white px-4 py-3 text-ink caret-royal-bright shadow-[inset_0_1px_2px_rgb(27_20_70/0.06)] placeholder:text-mist/55 transition duration-150 hover:border-royal/40 focus:border-royal-bright focus:outline-none focus:ring-4 focus:ring-royal-bright/15 disabled:cursor-not-allowed disabled:bg-sand disabled:opacity-60 aria-[invalid=true]:border-ember aria-[invalid=true]:ring-4 aria-[invalid=true]:ring-ember/15";
/** The words above a text box. */
export const LABEL = "block space-y-1.5 text-sm font-semibold text-ink/80";

/** A small tag: a status, a count. */
export const CHIP =
    "inline-flex items-center gap-1.5 rounded-full border border-ink/10 bg-sand px-2.5 py-0.5 text-xs font-semibold text-mist";

/** The small capitals above a heading, on paper. */
export const EYEBROW = "text-xs font-bold uppercase tracking-[0.18em] text-goldink";
/** The same, on the stage. */
export const EYEBROW_ON_STAGE = "text-xs font-bold uppercase tracking-[0.18em] text-gold";

/** A message that needs attention: a problem, or what to do next. */
export const NOTICE_BAD = "rounded-xl border border-ember/40 bg-ember/10 px-4 py-3 text-emberink";
export const NOTICE_WARN = "rounded-xl border border-gold/60 bg-gold/15 px-4 py-3 text-ink";
export const NOTICE_GOOD = "rounded-xl border border-leaf/40 bg-leaf/10 px-4 py-3 text-leafink";
