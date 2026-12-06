import { answerOptions, type TvState } from "@lo-quiz/shared";
import { AnswerOption } from "../components/AnswerOption";
import { useSecondsLeft } from "../countdown";
import { strings } from "../strings";
import { Standings } from "./Standings";

type Open = Extract<TvState, { screen: "question_open" }>;
type Closed = Extract<TvState, { screen: "question_closed" }>;

export function OpenQuestion({ state, clockOffset }: { state: Open; clockOffset: number }) {
    const left = useSecondsLeft(state.endsAt, clockOffset);

    return (
        <div className="flex h-full flex-col gap-8 p-16">
            <header className="flex items-center justify-between text-[40px]">
                <p>{strings.questionOf(state.index + 1, state.total)}</p>
                <p className="font-display text-8xl font-bold tabular-nums text-gold">{left}</p>
            </header>
            <h1 className="break-words font-display text-6xl font-bold leading-tight">
                {state.prompt}
            </h1>
            {/* The picture takes whatever room is left. */}
            <div className="min-h-0 flex-1">
                {state.imageUrl && (
                    <img src={state.imageUrl} alt="" className="mx-auto h-full object-contain" />
                )}
            </div>
            <div className="grid grid-cols-2 gap-6">
                {state.options.map((text, index) => (
                    // biome-ignore lint/suspicious/noArrayIndexKey: an option is its position.
                    <AnswerOption key={index} index={index} text={text} size="tv" />
                ))}
            </div>
            <p className="text-center text-[40px]">
                {strings.answered(state.answered, state.eligible)}
            </p>
        </div>
    );
}

// Written out in full so Tailwind can find the class names.
const BARS = { coral: "bg-coral", sky: "bg-sky", violet: "bg-violet", mint: "bg-mint" } as const;

export function ClosedQuestion({ state }: { state: Closed }) {
    const most = Math.max(1, ...state.distribution);

    return (
        <div className="flex h-full gap-12 p-14">
            <section className="flex w-[1000px] shrink-0 flex-col justify-center gap-4">
                <p className="text-[32px] opacity-80">
                    {strings.questionOf(state.index + 1, state.total)}
                    {state.skipped && (
                        <span className="font-bold text-gold"> · {strings.skipped}</span>
                    )}
                </p>
                <h1 className="break-words font-display text-[44px] font-bold leading-tight">
                    {state.prompt}
                </h1>
                {state.options.map((text, index) => {
                    const count = state.distribution[index] ?? 0;
                    const colour = answerOptions[index]?.color ?? "coral";
                    return (
                        // biome-ignore lint/suspicious/noArrayIndexKey: an option is its position.
                        <div key={index} className="flex items-center gap-5">
                            <div className="min-w-0 flex-1">
                                <AnswerOption
                                    index={index}
                                    text={text}
                                    size="results"
                                    mark={
                                        state.correct === undefined
                                            ? undefined
                                            : state.correct === index
                                              ? "correct"
                                              : "dimmed"
                                    }
                                />
                            </div>
                            <div className="w-28 shrink-0 space-y-2">
                                <p className="text-5xl font-bold tabular-nums">{count}</p>
                                <div className="h-4 rounded-full bg-white/10">
                                    <div
                                        className={`h-full rounded-full transition-[width] duration-700 ${BARS[colour]}`}
                                        style={{ width: `${(count / most) * 100}%` }}
                                    />
                                </div>
                            </div>
                        </div>
                    );
                })}
            </section>
            <section className="flex min-w-0 flex-1 flex-col justify-center">
                <Standings standings={state.standings} scores={state.groupScores} />
            </section>
        </div>
    );
}
