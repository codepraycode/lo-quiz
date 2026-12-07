import { answerOptions, type TvState } from "@lo-quiz/shared";
import { AnswerOption, QuestionView } from "@lo-quiz/ui";
import { motion } from "motion/react";
import { useSecondsLeft } from "../countdown";
import { strings } from "../strings";
import { Standings } from "./Standings";
import { useChime, useTicks } from "./sound";

type Open = Extract<TvState, { screen: "question_open" }>;
type Closed = Extract<TvState, { screen: "question_closed" }>;

export function OpenQuestion({ state, clockOffset }: { state: Open; clockOffset: number }) {
    const left = useSecondsLeft(state.endsAt, clockOffset);
    useTicks(left, state.sound);

    return (
        <QuestionView
            heading={strings.questionOf(state.index + 1, state.total)}
            secondsLeft={left}
            prompt={state.prompt}
            options={state.options}
            imageUrl={state.imageUrl}
            footer={strings.answered(state.answered, state.eligible)}
            progress={state.eligible > 0 ? state.answered / state.eligible : 0}
        />
    );
}

// Written out in full so Tailwind can find the class names.
const BARS = {
    ruby: "bg-ruby",
    iris: "bg-iris",
    marigold: "bg-marigold",
    emerald: "bg-emerald",
} as const;

// The reveal: the bars grow, then the right answer steps forward and the standings follow.
const GROW_S = 0.8;

export function ClosedQuestion({ state }: { state: Closed }) {
    const most = Math.max(1, ...state.distribution);
    // How the room did, as shares: never who. Polls have no right answer, so no "got it right".
    const total = state.distribution.reduce((sum, n) => sum + n, 0);
    const right =
        state.correct === undefined ? undefined : (state.distribution[state.correct] ?? 0);
    useChime(state.sound && !state.skipped && !state.paused);

    return (
        <div className="flex h-full gap-12 p-14">
            <section className="flex w-[1000px] shrink-0 flex-col justify-center gap-4">
                <p className="text-[32px] text-white/80">
                    {strings.questionOf(state.index + 1, state.total)}
                    {state.skipped && (
                        <span className="font-bold text-gold"> · {strings.skipped}</span>
                    )}
                </p>
                <h1 className="break-words font-display text-[44px] font-bold leading-tight">
                    {state.prompt}
                </h1>
                {right !== undefined && total > 0 && (
                    <p className="text-[32px] font-bold text-gold">
                        {strings.gotRight(right, total)}
                    </p>
                )}
                {state.options.map((text, index) => {
                    const count = state.distribution[index] ?? 0;
                    const colour = answerOptions[index]?.color ?? "ruby";
                    return (
                        // biome-ignore lint/suspicious/noArrayIndexKey: an option is its position.
                        <div key={index} className="flex items-center gap-5">
                            <motion.div
                                className="min-w-0 flex-1"
                                animate={
                                    state.correct === index ? { scale: [1, 1.04, 1] } : undefined
                                }
                                transition={{ delay: GROW_S, duration: 0.5 }}
                            >
                                <AnswerOption
                                    index={index}
                                    text={text}
                                    size="results"
                                    variant="plain"
                                    mark={
                                        state.correct === undefined
                                            ? undefined
                                            : state.correct === index
                                              ? "correct"
                                              : "dimmed"
                                    }
                                />
                            </motion.div>
                            <div className="w-44 shrink-0 space-y-2">
                                <p className="flex items-baseline gap-3 font-bold tabular-nums">
                                    <span className="text-5xl">{count}</span>
                                    <span className="text-[28px] font-medium text-white/75">
                                        {total > 0 ? Math.round((count / total) * 100) : 0}%
                                    </span>
                                </p>
                                <div className="h-4 rounded-full bg-white/20">
                                    <motion.div
                                        className={`h-full rounded-full ${BARS[colour]}`}
                                        initial={{ width: "0%" }}
                                        animate={{ width: `${(count / most) * 100}%` }}
                                        transition={{ duration: GROW_S, ease: "easeOut" }}
                                    />
                                </div>
                            </div>
                        </div>
                    );
                })}
            </section>
            <motion.section
                className="flex min-w-0 flex-1 flex-col justify-center"
                initial={{ opacity: 0, x: 40 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: GROW_S, duration: 0.5 }}
            >
                <Standings standings={state.standings} scores={state.groupScores} />
            </motion.section>
        </div>
    );
}
