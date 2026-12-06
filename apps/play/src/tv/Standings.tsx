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
        <table className="w-full table-fixed border-separate border-spacing-y-0.5 text-[32px] leading-tight">
            <thead className="text-left opacity-70">
                <tr>
                    <th className="w-20 font-normal">#</th>
                    <th className="font-normal">{strings.group}</th>
                    {scores && (
                        <th className="w-36 text-right font-normal">{strings.thisQuestion}</th>
                    )}
                    <th className="w-40 pr-4 text-right font-normal">{strings.total}</th>
                </tr>
            </thead>
            <tbody className="tabular-nums">
                {standings.map((row) => (
                    <tr key={row.groupIndex} className="bg-white/10">
                        <td className="pl-4 font-bold text-gold">{row.position}</td>
                        <td className="truncate">{row.name}</td>
                        {scores && (
                            <td className="text-right opacity-80">
                                {formatScore(scores[row.groupIndex] ?? null)}
                            </td>
                        )}
                        <td className="pr-4 text-right font-bold">{formatScore(row.total)}</td>
                    </tr>
                ))}
            </tbody>
        </table>
    );
}
