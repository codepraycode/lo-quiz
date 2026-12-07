import { formatGamePin, formatScore } from "@lo-quiz/shared";
import { AnswerOption, EYEBROW, INSET } from "@lo-quiz/ui";
import { useSecondsLeft } from "../countdown";
import { strings } from "../strings";
import type { Session } from "./controls";
import { PANEL, type Run } from "./ui";
import { WifiName } from "./WifiName";

type Of<S> = Extract<Session, { screen: S }>;

type TableProps = {
    standings: Of<"ended">["standings"];
    scores?: (number | null)[];
};

function Standings({ standings, scores }: TableProps) {
    return (
        <table className="w-full text-left tabular-nums">
            <thead className="text-xs uppercase tracking-wider text-mist">
                <tr>
                    <th className="w-10 pb-1 font-medium">#</th>
                    <th className="pb-1 font-medium">{strings.group}</th>
                    {scores && (
                        <th className="pb-1 text-right font-medium">{strings.thisQuestion}</th>
                    )}
                    <th className="pb-1 text-right font-medium">{strings.total}</th>
                </tr>
            </thead>
            <tbody>
                {standings.map((row) => (
                    <tr key={row.groupIndex} className="border-t border-ink/10">
                        <td className="py-2 font-bold text-goldink">{row.position}</td>
                        <td className="break-words">{row.name}</td>
                        {scores && (
                            <td className="text-right">
                                {formatScore(scores[row.groupIndex] ?? null)}
                            </td>
                        )}
                        <td className="text-right font-bold">{formatScore(row.total)}</td>
                    </tr>
                ))}
            </tbody>
        </table>
    );
}

type OptionsProps = { options: string[]; correct?: number; counts?: number[] };

/** The host sees the right answer; this screen is never the TV. */
function Options({ options, correct, counts }: OptionsProps) {
    return (
        <ul className="space-y-2">
            {options.map((text, index) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: an option is its position.
                <li key={index} className="flex items-center gap-3">
                    <div className="min-w-0 flex-1">
                        <AnswerOption
                            index={index}
                            text={text}
                            mark={
                                correct === undefined
                                    ? undefined
                                    : correct === index
                                      ? "correct"
                                      : "dimmed"
                            }
                        />
                    </div>
                    {counts && (
                        <span className="w-10 text-right text-2xl font-bold tabular-nums">
                            {counts[index] ?? 0}
                        </span>
                    )}
                </li>
            ))}
        </ul>
    );
}

function Countdown({ until, clockOffset }: { until: number; clockOffset: number }) {
    return (
        <span className="font-display text-3xl font-bold tabular-nums text-goldink">
            {useSecondsLeft(until, clockOffset)}
        </span>
    );
}

type Props = { state: Session; clockOffset: number; run: Run };

/** What the room is seeing, plus what only the host may. */
export function LiveView({ state, clockOffset, run }: Props) {
    switch (state.screen) {
        case "lobby":
            return (
                <section className={`${PANEL} space-y-4`}>
                    <h2 className="font-display text-2xl font-bold">{state.exercise.title}</h2>
                    {state.join?.pin && (
                        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-gold/30 bg-gold/[0.07] p-4">
                            <div>
                                <p className={EYEBROW}>{strings.gamePin}</p>
                                <p className="font-display text-5xl font-bold tabular-nums tracking-[0.12em] text-goldink">
                                    {formatGamePin(state.join.pin)}
                                </p>
                            </div>
                            {state.join.site && (
                                <p className="max-w-xs text-sm text-mist">
                                    {strings.gamePinAt(state.join.site)}
                                </p>
                            )}
                        </div>
                    )}
                    <p className="text-lg font-semibold">{strings.joined(state.registered)}</p>
                    <WifiName
                        key={state.join?.wifiName}
                        saved={state.join?.wifiName ?? ""}
                        run={run}
                    />
                    <ul className="grid grid-cols-2 gap-2">
                        {state.groups.map((group) => (
                            <li
                                key={group.name}
                                className={`${INSET} flex justify-between gap-2 px-3 py-2`}
                            >
                                <span className="min-w-0 break-words">{group.name}</span>
                                <span className="font-bold">{group.members}</span>
                            </li>
                        ))}
                    </ul>
                </section>
            );
        case "question_ready":
            return (
                <section className={`${PANEL} flex items-center justify-between`}>
                    <h2 className="font-display text-xl font-bold">
                        {strings.questionOf(state.index + 1, state.total)}
                    </h2>
                    {state.startsAt !== undefined && (
                        <Countdown until={state.startsAt} clockOffset={clockOffset} />
                    )}
                </section>
            );
        case "question_open":
            return (
                <section className={`${PANEL} space-y-3`}>
                    <p className="flex items-center justify-between">
                        <span>{strings.questionOf(state.index + 1, state.total)}</span>
                        <Countdown until={state.endsAt} clockOffset={clockOffset} />
                    </p>
                    <h2 className="break-words font-display text-xl font-bold">{state.prompt}</h2>
                    <Options options={state.options} correct={state.correct} />
                    <p className="font-semibold">
                        {strings.answered(state.answered, state.eligible)}
                    </p>
                    <ul className="grid grid-cols-2 gap-x-4 text-sm">
                        {state.byGroup.map((group, index) => (
                            <li
                                key={state.settings.groupNames[index]}
                                className="flex justify-between gap-2"
                            >
                                <span className="min-w-0 break-words">
                                    {state.settings.groupNames[index]}
                                </span>
                                <span className="tabular-nums">
                                    {group.answered}/{group.eligible}
                                </span>
                            </li>
                        ))}
                    </ul>
                </section>
            );
        case "question_closed":
            return (
                <section className={`${PANEL} space-y-3`}>
                    <p>
                        {strings.questionOf(state.index + 1, state.total)}
                        {state.skipped && (
                            <span className="text-goldink"> · {strings.skipped}</span>
                        )}
                    </p>
                    <h2 className="break-words font-display text-xl font-bold">{state.prompt}</h2>
                    <Options
                        options={state.options}
                        correct={state.correct}
                        counts={state.distribution}
                    />
                    <Standings standings={state.standings} scores={state.groupScores} />
                </section>
            );
        case "ended":
            return (
                <section className={`${PANEL} space-y-3`}>
                    <h2 className="font-display text-xl font-bold">{strings.finalResults}</h2>
                    <Standings standings={state.standings} />
                </section>
            );
    }
}
