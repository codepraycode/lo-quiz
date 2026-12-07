import { formatGamePin, formatScore, standingsView } from "@lo-quiz/shared";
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
    const { rows, lead, climber } = standingsView(standings, scores);
    const first = lead?.names[0];
    const leadLine =
        lead && first
            ? lead.gap !== null
                ? strings.leadBy(first, formatScore(lead.gap))
                : lead.names.length > 1
                  ? strings.levelAtTop(lead.names)
                  : null
            : null;

    return (
        <div className="space-y-3">
            <ul className="space-y-1.5">
                {rows.map((row) => (
                    <li
                        key={row.groupIndex}
                        className="relative flex items-center gap-3 overflow-hidden rounded-xl border border-ink/10 bg-white px-3 py-2 tabular-nums"
                    >
                        {/* The row fills to the group's share of the top score. */}
                        <span
                            aria-hidden="true"
                            className={`absolute inset-y-0 left-0 transition-[width] duration-700 ${
                                row.position === 1 ? "bg-gold/35" : "bg-royal/10"
                            }`}
                            style={{ width: `${row.share * 100}%` }}
                        />
                        <span
                            className={`relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-display font-bold ${
                                row.position === 1
                                    ? "bg-goldleaf text-ink"
                                    : "bg-royal/10 text-royal"
                            }`}
                        >
                            {row.position}
                        </span>
                        <span className="relative min-w-0 flex-1 break-words font-semibold">
                            {row.name}
                        </span>
                        {row.gained !== undefined && (
                            <span
                                className={`relative text-sm font-semibold ${
                                    row.gained ? "text-leafink" : "text-mist"
                                }`}
                            >
                                {row.gained === null ? "—" : `+${formatScore(row.gained)}`}
                            </span>
                        )}
                        {row.moved !== null && row.moved !== 0 && (
                            <span
                                className={`relative text-sm font-bold ${
                                    row.moved > 0 ? "text-leafink" : "text-emberink"
                                }`}
                            >
                                {row.moved > 0 ? "▲" : "▼"}
                                {Math.abs(row.moved)}
                            </span>
                        )}
                        <span className="relative w-14 text-right font-bold">
                            {formatScore(row.total)}
                        </span>
                    </li>
                ))}
            </ul>
            {(leadLine || climber) && (
                <ul className="space-y-0.5 text-sm text-mist">
                    {leadLine && <li>{leadLine}</li>}
                    {climber && <li>▲ {strings.climbed(climber.name, climber.places)}</li>}
                </ul>
            )}
        </div>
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
        case "lobby": {
            const most = Math.max(1, ...state.groups.map((group) => group.members));
            return (
                <section className={`${PANEL} space-y-5`}>
                    <div className="flex flex-wrap items-end justify-between gap-4">
                        <div>
                            <h2 className="font-display text-2xl font-bold">
                                {state.exercise.title}
                            </h2>
                            <p className="font-display text-5xl font-bold leading-tight text-royal">
                                {strings.joined(state.registered)}
                            </p>
                        </div>
                        {state.join?.pin && (
                            <div className="rounded-2xl border border-gold/30 bg-gold/[0.07] px-4 py-3">
                                <p className={EYEBROW}>{strings.gamePin}</p>
                                <p className="font-display text-4xl font-bold tabular-nums tracking-[0.1em] text-goldink">
                                    {formatGamePin(state.join.pin)}
                                </p>
                                {state.join.site && (
                                    <p className="text-xs text-mist">
                                        {strings.gamePinAt(state.join.site)}
                                    </p>
                                )}
                            </div>
                        )}
                    </div>
                    {/* Who is joining, and where: the thing to watch while people arrive. */}
                    <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,11rem),1fr))] gap-3">
                        {state.groups.map((group, index) => (
                            <li key={group.name} className={`${INSET} space-y-2 p-3`}>
                                <p className="flex items-center gap-2 font-semibold">
                                    <span
                                        aria-hidden="true"
                                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-royal/10 font-display text-sm font-bold text-royal"
                                    >
                                        {String.fromCharCode(65 + index)}
                                    </span>
                                    <span className="min-w-0 truncate">{group.name}</span>
                                </p>
                                <p className="font-display text-4xl font-bold leading-none tabular-nums">
                                    {group.members}
                                </p>
                                <div className="h-2 overflow-hidden rounded-full bg-ink/10">
                                    <div
                                        className="h-full rounded-full bg-gold transition-[width] duration-700"
                                        style={{ width: `${(group.members / most) * 100}%` }}
                                    />
                                </div>
                            </li>
                        ))}
                    </ul>
                    {/* Needed once, not watched: tucked away. */}
                    <details className="text-sm">
                        <summary className="cursor-pointer text-mist">
                            {strings.dashboard.wifiShown(state.join?.wifiName ?? "")}
                        </summary>
                        <div className="pt-2">
                            <WifiName
                                key={state.join?.wifiName}
                                saved={state.join?.wifiName ?? ""}
                                run={run}
                            />
                        </div>
                    </details>
                </section>
            );
        }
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
