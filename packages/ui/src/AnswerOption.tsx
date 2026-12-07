import { answerOptions } from "@lo-quiz/shared";

// Written out in full so Tailwind can find the class names. Each option is told apart three ways:
// a solid strip down its edge and a pale tab (colour), a big letter, and a small shape.
const LOOK = {
    ruby: {
        strip: "bg-ruby",
        tab: "bg-ruby/15 text-rubyink",
        press: "enabled:active:bg-ruby/10",
    },
    iris: {
        strip: "bg-iris",
        tab: "bg-iris/15 text-irisink",
        press: "enabled:active:bg-iris/10",
    },
    marigold: {
        strip: "bg-marigold",
        tab: "bg-marigold/25 text-goldink",
        press: "enabled:active:bg-marigold/10",
    },
    emerald: {
        strip: "bg-emerald",
        tab: "bg-emerald/15 text-leafink",
        press: "enabled:active:bg-emerald/10",
    },
} as const;

/** chosen: this phone's answer. correct: the revealed answer. dimmed: one of the others. */
export type Mark = "chosen" | "correct" | "dimmed";

const MARKS: Record<Mark, { look: string; badge?: string; badgeLook?: string; says?: string }> = {
    chosen: {
        look: "border-royal-bright bg-royal/[0.06] ring-2 ring-royal-bright",
        badge: "You",
        badgeLook: "bg-royal text-white",
        says: "your answer",
    },
    correct: {
        look: "border-leaf bg-leaf/10 ring-2 ring-leaf",
        badge: "✓",
        badgeLook: "bg-leaf text-white",
        says: "correct answer",
    },
    dimmed: { look: "opacity-55" },
};

// tv: the open question. results: the same, smaller, so four long options fit beside the standings.
const SIZES = {
    phone: {
        box: "min-h-16 rounded-2xl text-lg",
        strip: "w-2",
        inner: "gap-3 p-2.5 pr-3",
        tab: "h-11 w-11 rounded-xl",
        letter: "text-2xl",
        shape: "text-[10px]",
        badge: "px-2.5 py-0.5 text-sm",
    },
    tv: {
        box: "min-h-[9rem] rounded-[2rem] text-[40px]",
        strip: "w-4",
        inner: "gap-8 p-5 pr-8",
        tab: "h-28 w-28 rounded-3xl",
        letter: "text-[64px]",
        shape: "text-[22px]",
        badge: "px-5 py-1 text-[36px]",
    },
    results: {
        box: "min-h-28 rounded-3xl text-[32px]",
        strip: "w-3",
        inner: "gap-6 p-3 pr-6",
        tab: "h-[5.5rem] w-[5.5rem] rounded-2xl",
        letter: "text-[48px]",
        shape: "text-[18px]",
        badge: "px-4 py-0.5 text-[30px]",
    },
} as const;

/** The plain look, for the TV: flat and read-only, so nothing on it seems to be tappable. */
const EDGE = {
    ruby: "border-ruby",
    iris: "border-iris",
    marigold: "border-marigold",
    emerald: "border-emerald",
} as const;

const PLAIN = {
    phone: {
        box: "min-h-16 gap-4 pl-4 pr-4 text-lg border-l-8",
        letter: "text-3xl",
        shape: "text-sm",
        badge: "text-xl",
    },
    tv: {
        box: "min-h-[9rem] gap-8 pl-9 pr-9 text-[40px] border-l-[14px]",
        letter: "text-[64px]",
        shape: "text-[28px]",
        badge: "text-[48px]",
    },
    results: {
        box: "min-h-28 gap-6 pl-7 pr-7 text-[32px] border-l-[12px]",
        letter: "text-[48px]",
        shape: "text-[22px]",
        badge: "text-[40px]",
    },
} as const;

type Props = {
    /** 0 to 3: gives the letter, shape and colour (spec §2.2). */
    index: number;
    text: string;
    mark?: Mark;
    /** Without this it is only a picture, as on the TV. */
    onSelect?: () => void;
    disabled?: boolean;
    size?: keyof typeof SIZES;
    /**
     * "slip" is a paper card that can be tapped. "plain" is a flat line on the stage that only
     * shows the option: it has no shadow, no raised card and no badge that looks like a button.
     */
    variant?: "slip" | "plain";
};

export function AnswerOption({
    index,
    text,
    mark,
    onSelect,
    disabled,
    size = "phone",
    variant = "slip",
}: Props) {
    const option = answerOptions[index];
    if (!option) return null;

    if (variant === "plain")
        return <PlainOption index={index} text={text} mark={mark} size={size} />;

    const marked = mark ? MARKS[mark] : undefined;
    const sizes = SIZES[size];
    const look = LOOK[option.color];
    // A paper slip with a coloured stub, not a coloured slab: the slip is white, the colour is the clue.
    const press = onSelect
        ? `transition active:translate-y-px disabled:cursor-default ${look.press}`
        : "";
    const className = `flex w-full items-stretch overflow-hidden border bg-white text-left font-semibold text-ink shadow-card ${press} ${
        marked?.look ?? "border-ink/10"
    } ${sizes.box}`;

    const content = (
        <>
            <span aria-hidden="true" className={`shrink-0 ${look.strip} ${sizes.strip}`} />
            <span className={`flex min-w-0 flex-1 items-center ${sizes.inner}`}>
                <span
                    className={`flex shrink-0 flex-col items-center justify-center font-display font-bold leading-none ${look.tab} ${sizes.tab}`}
                >
                    <span className={sizes.letter}>{option.label}</span>
                    <span aria-hidden="true" className={`mt-1 ${sizes.shape}`}>
                        {option.shape}
                    </span>
                </span>
                {/* Long words must wrap rather than push the page sideways. */}
                <span className="min-w-0 flex-1 break-words leading-snug">{text}</span>
                {marked?.badge && (
                    <span className={`rounded-full font-bold ${marked.badgeLook} ${sizes.badge}`}>
                        <span aria-hidden="true">{marked.badge}</span>
                        <span className="sr-only">({marked.says})</span>
                    </span>
                )}
            </span>
        </>
    );

    return onSelect ? (
        <button type="button" className={className} onClick={onSelect} disabled={disabled}>
            {content}
        </button>
    ) : (
        <div className={className}>{content}</div>
    );
}

function PlainOption({
    index,
    text,
    mark,
    size,
}: {
    index: number;
    text: string;
    mark?: Mark;
    size: keyof typeof PLAIN;
}) {
    const option = answerOptions[index];
    if (!option) return null;
    const sizes = PLAIN[size];
    const look =
        mark === "correct"
            ? "bg-leaf/30 text-white"
            : mark === "dimmed"
              ? "bg-white/[0.06] text-white/50"
              : "bg-white/10 text-white";

    return (
        <div
            className={`flex items-center rounded-r-2xl font-semibold ${EDGE[option.color]} ${look} ${sizes.box}`}
        >
            {/* Colour is never the only clue: every option has its letter and shape. */}
            <span className="flex shrink-0 items-baseline gap-3 font-display font-bold leading-none">
                <span className={sizes.letter}>{option.label}</span>
                <span aria-hidden="true" className={`opacity-70 ${sizes.shape}`}>
                    {option.shape}
                </span>
            </span>
            <span className="min-w-0 flex-1 break-words leading-snug">{text}</span>
            {mark === "correct" && (
                <span className={`font-bold text-emerald ${sizes.badge}`}>
                    <span aria-hidden="true">✓</span>
                    <span className="sr-only">(correct answer)</span>
                </span>
            )}
        </div>
    );
}
