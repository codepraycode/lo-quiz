import { answerOptions } from "@lo-quiz/shared";

// Written out in full so Tailwind can find the class names.
const BACKGROUND = {
    coral: "bg-coral",
    sky: "bg-sky",
    violet: "bg-violet",
    mint: "bg-mint",
} as const;

/** chosen: this phone's answer. correct: the revealed answer. dimmed: one of the others. */
export type Mark = "chosen" | "correct" | "dimmed";

const MARKS: Record<Mark, { look: string; badge?: string; says?: string }> = {
    chosen: { look: "ring-4 ring-white", badge: "You", says: "your answer" },
    correct: { look: "ring-4 ring-gold", badge: "✓", says: "correct answer" },
    dimmed: { look: "opacity-50 saturate-50" },
};

// tv: the open question. results: the same, smaller, so four long options fit beside the standings.
const SIZES = {
    phone: {
        box: "min-h-16 gap-3 rounded-2xl px-3 py-3 text-lg",
        tile: "h-11 w-11 rounded-xl",
        shape: "text-xl",
        letter: "text-[11px]",
        badge: "text-xl",
    },
    tv: {
        box: "min-h-[9rem] gap-8 rounded-3xl px-8 text-[40px]",
        tile: "h-24 w-24 rounded-2xl",
        shape: "text-5xl",
        letter: "text-[28px]",
        badge: "text-5xl",
    },
    results: {
        box: "min-h-28 gap-6 rounded-3xl px-6 py-2 text-[32px]",
        tile: "h-[4.5rem] w-[4.5rem] rounded-2xl",
        shape: "text-3xl",
        letter: "text-[24px]",
        badge: "text-5xl",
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
    // A key you can press: a darker lip along the bottom, and it sinks a little when tapped.
    const key = onSelect
        ? "shadow-[inset_0_-4px_0_rgb(16_13_31/0.2)] transition active:translate-y-px active:shadow-none disabled:cursor-default"
        : "shadow-[inset_0_-4px_0_rgb(16_13_31/0.2)]";
    const className = `flex w-full items-center text-left font-semibold text-night ${
        BACKGROUND[option.color]
    } ${key} ${marked?.look ?? ""} ${sizes.box}`;

    // Colour is never the only clue: every option has its letter and shape.
    const content = (
        <>
            <span
                className={`flex shrink-0 flex-col items-center justify-center bg-night/15 leading-none ${sizes.tile}`}
            >
                <span aria-hidden="true" className={sizes.shape}>
                    {option.shape}
                </span>
                <span className={`mt-0.5 font-bold ${sizes.letter}`}>{option.label}</span>
            </span>
            {/* Long words must wrap rather than push the page sideways. */}
            <span className="min-w-0 flex-1 break-words leading-snug">{text}</span>
            {marked?.badge && (
                <span className={`font-bold ${sizes.badge}`}>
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
