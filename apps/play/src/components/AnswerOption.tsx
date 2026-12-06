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
    dimmed: { look: "opacity-60" },
};

// tv: the open question. results: the same, smaller, so four long options fit beside the standings.
const SIZES = {
    phone: {
        box: "min-h-16 gap-3 rounded-2xl px-4 py-3 text-lg",
        shape: "text-2xl",
        letter: "text-sm",
        badge: "text-xl",
    },
    tv: {
        box: "min-h-[9rem] gap-8 rounded-3xl px-8 text-[40px]",
        shape: "text-6xl",
        letter: "text-[32px]",
        badge: "text-5xl",
    },
    results: {
        box: "min-h-28 gap-6 rounded-3xl px-6 py-2 text-[32px]",
        shape: "text-4xl",
        letter: "text-[32px]",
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
    const className = `flex w-full items-center text-left font-semibold text-night ${
        BACKGROUND[option.color]
    } ${marked?.look ?? ""} ${sizes.box}`;

    // Colour is never the only clue: every option has its letter and shape.
    const content = (
        <>
            <span className="flex shrink-0 flex-col items-center leading-none">
                <span aria-hidden="true" className={sizes.shape}>
                    {option.shape}
                </span>
                <span className={`font-bold ${sizes.letter}`}>{option.label}</span>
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
