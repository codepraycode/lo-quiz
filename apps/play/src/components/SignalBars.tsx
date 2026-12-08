import type { SignalLevel } from "@lo-quiz/shared";
import { strings } from "../strings";

const HEIGHTS = ["h-1", "h-2", "h-3", "h-4"];

/** Four bars, filled to the level, with what they measure written beside them. */
export function SignalBars({ level, label }: { level: SignalLevel; label: string }) {
    return (
        <span
            role="img"
            aria-label={`${label}: ${strings.signal[level]}`}
            title={`${label}: ${strings.signal[level]}`}
            className="inline-flex items-end gap-2 text-xs font-semibold"
        >
            <span aria-hidden="true">{level === 0 ? strings.signal[0] : label}</span>
            <span aria-hidden="true" className="flex items-end gap-0.5">
                {HEIGHTS.map((height, bar) => (
                    <span
                        key={height}
                        className={`w-1 rounded-sm ${height} ${bar < level ? "bg-current" : "bg-current opacity-25"}`}
                    />
                ))}
            </span>
        </span>
    );
}
