import { formatScore, type TvState } from "@lo-quiz/shared";
import { strings } from "../strings";

type Standing = Extract<TvState, { screen: "ended" }>["standings"][number];

type Props = {
    standings: Standing[];
    /** This question's scores, in group order. */
    scores?: (number | null)[];
};

/** Groups only, never a person. Fits 20 rows. */
export function Standings({ standings, scores }: Props) {
    return (
        <div className="rounded-[32px] border border-white/10 bg-surface/90 p-6 shadow-raised">
            <table className="w-full table-fixed border-separate border-spacing-y-1 text-[32px] leading-tight">
                <thead className="text-left text-[26px] uppercase tracking-wider text-mist">
                    <tr>
                        <th className="w-20 pl-4 font-medium">#</th>
                        <th className="font-medium">{strings.group}</th>
                        {scores && (
                            <th className="w-36 text-right font-medium">{strings.thisQuestion}</th>
                        )}
                        <th className="w-40 pr-4 text-right font-medium">{strings.total}</th>
                    </tr>
                </thead>
                <tbody className="tabular-nums">
                    {standings.map((row) => (
                        <tr
                            key={row.groupIndex}
                            className={
                                row.position === 1
                                    ? "bg-gold/15 [&>td:first-child]:rounded-l-xl [&>td:last-child]:rounded-r-xl"
                                    : "bg-white/[0.06] [&>td:first-child]:rounded-l-xl [&>td:last-child]:rounded-r-xl"
                            }
                        >
                            <td className="py-1 pl-4 font-bold text-gold">{row.position}</td>
                            <td className="truncate">{row.name}</td>
                            {scores && (
                                <td className="text-right text-mist">
                                    {formatScore(scores[row.groupIndex] ?? null)}
                                </td>
                            )}
                            <td className="pr-4 text-right font-bold">{formatScore(row.total)}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}
