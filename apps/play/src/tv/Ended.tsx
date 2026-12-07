import { formatScore, type TvState } from "@lo-quiz/shared";
import { strings } from "../strings";
import { HostLogos, Wordmark } from "./Brand";
import { Standings } from "./Standings";

type State = Extract<TvState, { screen: "ended" }>;

// Second, first, third: as on a real podium.
const STEPS = [
    { position: 2, height: "h-44", colour: "bg-white", delay: "0.5s" },
    { position: 1, height: "h-64", colour: "bg-goldleaf", delay: "0.9s" },
    { position: 3, height: "h-32", colour: "bg-iris !text-white", delay: "0.2s" },
];

export function Ended({ state }: { state: State }) {
    return (
        <div className="flex h-full gap-12 p-14">
            <section className="flex w-[1000px] shrink-0 flex-col">
                <header className="flex items-start justify-between gap-6">
                    <div>
                        <Wordmark className="text-5xl" />
                        <h1 className="font-display text-7xl font-bold">{strings.finalResults}</h1>
                    </div>
                    <HostLogos size="lg" />
                </header>
                <div className="flex flex-1 items-end gap-6">
                    {STEPS.map(({ position, height, colour, delay }) => {
                        // Tied groups share a step.
                        const here = state.podium.filter((g) => g.position === position);
                        return (
                            <div
                                key={position}
                                className="flex min-w-0 flex-1 animate-rise flex-col gap-3"
                                style={{ animationDelay: delay }}
                            >
                                {/* Too many to stack: the table beside it names them all. */}
                                {here.length > 3 ? (
                                    <p className="text-center text-5xl font-bold">
                                        {strings.tied(here.length)}
                                    </p>
                                ) : (
                                    <ul className="space-y-2 text-center">
                                        {here.map((group) => (
                                            <li
                                                key={group.groupIndex}
                                                className="break-words text-5xl font-bold"
                                            >
                                                {group.name}
                                            </li>
                                        ))}
                                    </ul>
                                )}
                                {here[0] && (
                                    <p className="text-center text-[40px] tabular-nums text-white/80">
                                        {formatScore(here[0].total)}
                                    </p>
                                )}
                                <div
                                    className={`flex items-center justify-center rounded-t-3xl font-display text-8xl font-bold text-ink shadow-raised ${height} ${colour}`}
                                >
                                    {position}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </section>
            <section className="flex min-w-0 flex-1 flex-col justify-center">
                <Standings standings={state.standings} />
            </section>
        </div>
    );
}
