import { formatScore, type TvState } from "@lo-quiz/shared";
import { strings } from "../strings";
import { HostLogos, Wordmark } from "./Brand";
import { cardLayout } from "./cards";

type State = Extract<TvState, { screen: "ended" }>;

/** The rank badge: gold, silver and bronze for the first three places, plain for the rest. */
const BADGES: Record<number, string> = {
    1: "bg-goldleaf text-ink",
    2: "bg-white text-ink",
    3: "bg-[#E39A5B] text-ink",
};

/** The groups as the lobby showed them, now in the order they finished. Tied groups share a place. */
export function Ended({ state }: { state: State }) {
    const ranked = [...state.standings].sort(
        (a, b) => a.position - b.position || a.groupIndex - b.groupIndex,
    );
    const top = Math.max(0, ...ranked.map((group) => group.total));
    const size = cardLayout(ranked.length);

    return (
        <div className="flex h-full flex-col gap-8 p-14">
            <header className="flex items-center justify-between gap-8">
                <div className="flex items-center gap-8">
                    <Wordmark className="border-r-2 border-white/25 pr-8 text-6xl" />
                    <h1 className="font-display text-7xl font-bold">{strings.finalResults}</h1>
                </div>
                <HostLogos size="tv" />
            </header>

            <ol className={`grid min-h-0 flex-1 auto-rows-fr gap-4 ${size.cols}`}>
                {ranked.map((group) => (
                    <li
                        key={group.groupIndex}
                        className={`relative flex min-w-0 animate-rise flex-col justify-between overflow-hidden rounded-3xl border p-5 ${
                            group.position === 1
                                ? "border-4 border-gold bg-gold/20"
                                : "border-white/20 bg-white/10"
                        }`}
                    >
                        <p className={`flex items-center gap-3 font-semibold ${size.name}`}>
                            <span
                                className={`flex h-[1.6em] shrink-0 items-center justify-center rounded-full px-[0.5em] font-display text-[0.8em] font-bold ${
                                    BADGES[group.position] ?? "bg-white/15"
                                }`}
                            >
                                {strings.rank(group.position)}
                            </span>
                            <span className="truncate">{group.name}</span>
                        </p>
                        <p
                            className={`font-display font-bold leading-none tabular-nums text-gold ${size.count}`}
                        >
                            {formatScore(group.total)}
                        </p>
                        <div className="h-3 overflow-hidden rounded-full bg-white/20">
                            <div
                                className="h-full rounded-full bg-gold"
                                style={{ width: `${top > 0 ? (group.total / top) * 100 : 0}%` }}
                            />
                        </div>
                    </li>
                ))}
            </ol>
        </div>
    );
}
