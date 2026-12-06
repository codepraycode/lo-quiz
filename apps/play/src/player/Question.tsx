import type { PlayerState } from "@lo-quiz/shared";
import { AnswerOption } from "../components/AnswerOption";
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
        <div className="w-full space-y-3">
            <p className="flex justify-between text-sm opacity-80">
                <span>{strings.questionOf(state.index + 1, state.total)}</span>
                <span className="text-lg font-bold tabular-nums">{left}</span>
            </p>
            <h2 className="break-words text-xl font-semibold">{state.prompt}</h2>
            {state.imageUrl && (
                <img src={state.imageUrl} alt="" className="mx-auto max-h-40 rounded-xl" />
            )}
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
            <p role="status" className="min-h-7 text-center text-lg font-semibold">
                {note}
            </p>
        </div>
    );
}
