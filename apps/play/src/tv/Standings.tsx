import { formatScore, standingsView, type TvState } from "@lo-quiz/shared";
import { motion } from "motion/react";
import { strings } from "../strings";

type Standing = Extract<TvState, { screen: "ended" }>["standings"][number];

type Props = {
    standings: Standing[];
    /** This question's scores, in group order. */
    scores?: (number | null)[];
};

// Rows shrink as groups are added, so even 20 fit. Fewer groups get bigger, calmer rows.
function density(count: number) {
    if (count <= 6) return { row: "h-[88px]", text: "text-[44px]", badge: "h-14 w-14 text-[34px]" };
    if (count <= 10)
        return { row: "h-[68px]", text: "text-[36px]", badge: "h-11 w-11 text-[28px]" };
    if (count <= 14) return { row: "h-[54px]", text: "text-[32px]", badge: "h-9 w-9 text-[24px]" };
    return { row: "h-[40px]", text: "text-[28px]", badge: "h-8 w-8 text-[22px]" };
}

/** Silver and bronze for second and third place (the leader's row is gold); the rest are plain. */
function medal(position: number) {
    if (position === 2) return "bg-white text-ink";
    if (position === 3) return "bg-[#E39A5B] text-ink";
    return "bg-white/15 text-white";
}

function Movement({ moved, leader }: { moved: number | null; leader: boolean }) {
    if (moved === null || moved === 0) return null;
    const up = leader ? "text-leafink" : "text-emerald";
    const down = leader ? "text-emberink" : "text-[#FF9A92]";
    return (
        <span className={`relative shrink-0 text-[0.7em] font-bold ${moved > 0 ? up : down}`}>
            {moved > 0 ? "▲" : "▼"}
            {Math.abs(moved)}
        </span>
    );
}

/**
 * The group league table. Each row's bar fills to the group's share of the top score, so the
 * race can be read from across the room. Groups only, never a person.
 */
export function Standings({ standings, scores }: Props) {
    const { rows, lead, climber } = standingsView(standings, scores);
    const size = density(rows.length);
    const roomy = rows.length <= 10;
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
        <div className="flex flex-col gap-5">
            {rows.length <= 14 && (
                <p className="font-display text-[40px] font-bold">{strings.standingsTitle}</p>
            )}
            <ul className={rows.length > 10 ? "space-y-1" : "space-y-2.5"}>
                {rows.map((row) => {
                    const leader = row.position === 1;
                    return (
                        <li
                            key={row.groupIndex}
                            className={`relative flex items-center gap-4 overflow-hidden rounded-2xl border pl-3 pr-5 tabular-nums ${size.row} ${size.text} ${
                                leader
                                    ? "border-gold bg-gold/20 text-ink"
                                    : "border-white/15 bg-white/10"
                            }`}
                        >
                            {/* The bar: the row itself fills to the group's share of the top score. */}
                            <motion.div
                                aria-hidden="true"
                                className={`absolute inset-y-0 left-0 ${leader ? "bg-goldleaf" : "bg-royal-bright/80"}`}
                                initial={{ width: "0%" }}
                                animate={{ width: `${row.share * 100}%` }}
                                transition={{ duration: 0.9, ease: "easeOut" }}
                            />
                            <span
                                className={`relative flex shrink-0 items-center justify-center rounded-full font-display font-bold ${size.badge} ${
                                    leader ? "bg-ink text-gold" : medal(row.position)
                                }`}
                            >
                                {row.position}
                            </span>
                            <span className="relative min-w-0 flex-1 truncate font-semibold">
                                {row.name}
                            </span>
                            {row.gained !== undefined && (
                                <span
                                    className={`relative shrink-0 text-[0.7em] font-semibold ${
                                        row.gained
                                            ? leader
                                                ? "text-leafink"
                                                : "text-emerald"
                                            : leader
                                              ? "text-ink/55"
                                              : "text-white/50"
                                    }`}
                                >
                                    {row.gained === null ? "—" : `+${formatScore(row.gained)}`}
                                </span>
                            )}
                            <Movement moved={row.moved} leader={leader} />
                            <span className="relative w-36 shrink-0 text-right font-bold">
                                {formatScore(row.total)}
                            </span>
                        </li>
                    );
                })}
            </ul>
            {roomy && (leadLine || climber) && (
                <ul className="space-y-1 text-[30px] text-white/85">
                    {leadLine && <li>{leadLine}</li>}
                    {climber && <li>▲ {strings.climbed(climber.name, climber.places)}</li>}
                </ul>
            )}
        </div>
    );
}
