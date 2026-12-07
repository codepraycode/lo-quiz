import { answerOptions } from "@lo-quiz/shared";

// Written out in full so Tailwind can find the class names.
const TILE = {
    ruby: "bg-ruby",
    iris: "bg-iris",
    marigold: "bg-marigold",
    emerald: "bg-emerald",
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
        box: "min-h-16 gap-3 rounded-2xl p-2.5 pr-3 text-lg",
        tile: "h-11 w-11 rounded-xl",
        shape: "text-xl",
        letter: "text-[11px]",
        badge: "px-2.5 py-0.5 text-sm",
    },
    tv: {
        box: "min-h-[9rem] gap-8 rounded-[2rem] p-5 pr-8 text-[40px]",
        tile: "h-28 w-28 rounded-3xl",
        shape: "text-6xl",
        letter: "text-[28px]",
        badge: "px-5 py-1 text-[36px]",
    },
    results: {
        box: "min-h-28 gap-6 rounded-3xl p-3 pr-6 text-[32px]",
        tile: "h-[5.5rem] w-[5.5rem] rounded-2xl",
        shape: "text-4xl",
        letter: "text-[24px]",
        badge: "px-4 py-0.5 text-[30px]",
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
};

export function AnswerOption({ index, text, mark, onSelect, disabled, size = "phone" }: Props) {
    const option = answerOptions[index];
    if (!option) return null;

    const marked = mark ? MARKS[mark] : undefined;
    const sizes = SIZES[size];
    // A card with a coloured tile, not a coloured slab: the card is paper, the colour is the clue.
    const press = onSelect
        ? "transition active:translate-y-px enabled:hover:border-royal-bright/50 disabled:cursor-default"
        : "";
    const className = `flex w-full items-center border bg-white text-left font-semibold text-ink shadow-card ${press} ${
        marked?.look ?? "border-ink/10"
    } ${sizes.box}`;

    // Colour is never the only clue: every option has its letter and shape.
    const content = (
        <>
            <span
                className={`flex shrink-0 flex-col items-center justify-center leading-none ${TILE[option.color]} ${option.ink} ${sizes.tile}`}
            >
                <span aria-hidden="true" className={sizes.shape}>
                    {option.shape}
                </span>
                <span className={`mt-0.5 font-bold ${sizes.letter}`}>{option.label}</span>
            </span>
            {/* Long words must wrap rather than push the page sideways. */}
            <span className="min-w-0 flex-1 break-words leading-snug">{text}</span>
            {marked?.badge && (
                <span className={`rounded-full font-bold ${marked.badgeLook} ${sizes.badge}`}>
                    <span aria-hidden="true">{marked.badge}</span>
                    <span className="sr-only">({marked.says})</span>
                </span>
            )}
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
