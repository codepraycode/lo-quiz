import type { PlayerState } from "@lo-quiz/shared";
import { AnswerOption } from "@lo-quiz/ui";
import { useSecondsLeft } from "../countdown";
import { strings } from "../strings";

type Open = Extract<PlayerState, { screen: "question_open" }>;

type Props = {
    state: Open;
    clockOffset: number;
    online: boolean;
    /** The tapped option, until the console confirms it. */
    sending: number | null;
    problem: string | null;
    onAnswer: (option: number) => void;
};

export function Question({ state, online, clockOffset, sending, problem, onAnswer }: Props) {
    const left = useSecondsLeft(state.endsAt, clockOffset);
    const chosen = state.you.option ?? sending;
    const closed = !state.you.canAnswer || chosen !== null || left === 0;

    const note = !state.you.canAnswer
        ? strings.nextQuestion
        : state.you.option === null && sending !== null && !online
          ? strings.notSent
          : chosen !== null
            ? strings.lockedIn
            : left === 0
              ? strings.timeUp
              : problem;

    return (
        <div className="w-full animate-rise space-y-4">
            <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-mist">
                    {strings.questionOf(state.index + 1, state.total)}
                </p>
                <p
                    className={`min-w-14 rounded-full border px-3 py-1 text-center font-display text-xl font-bold tabular-nums ${
                        left <= 5 && left > 0
                            ? "border-coral/50 bg-coral/10 text-coral"
                            : "border-white/10 bg-white/[0.07] text-gold"
                    }`}
                >
                    {left}
                </p>
            </div>
            <h2 className="break-words font-display text-2xl font-bold leading-snug">
                {state.prompt}
            </h2>
            {state.imageUrl && (
                <img
                    src={state.imageUrl}
                    alt=""
                    className="mx-auto max-h-40 rounded-2xl border border-white/10"
                />
            )}
            <div className="space-y-3">
                {state.options.map((text, index) => (
                    <AnswerOption
                        // biome-ignore lint/suspicious/noArrayIndexKey: an option is its position.
                        key={index}
                        index={index}
                        text={text}
                        mark={chosen === null ? undefined : chosen === index ? "chosen" : "dimmed"}
                        disabled={closed}
                        onSelect={() => onAnswer(index)}
                    />
                ))}
            </div>
            <p role="status" className="min-h-7 text-center font-semibold text-mist">
                {chosen !== null && state.you.canAnswer && (
                    <span aria-hidden="true" className="mr-1.5 text-mint">
                        ✓
                    </span>
                )}
                {note}
            </p>
        </div>
    );
}
