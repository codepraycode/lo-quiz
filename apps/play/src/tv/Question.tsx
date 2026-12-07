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
                                    mark={
                                        state.correct === undefined
                                            ? undefined
                                            : state.correct === index
                                              ? "correct"
                                              : "dimmed"
                                    }
                                />
                            </motion.div>
                            <div className="w-28 shrink-0 space-y-2">
                                <p className="text-5xl font-bold tabular-nums">{count}</p>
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
