import { defaultGroupName } from "@lo-quiz/shared";
import { useState } from "react";
import { strings } from "../strings";

type Props = {
    count: number;
    /** What is typed for each group so far (empty or the usual name means "not renamed"). */
    names: readonly string[];
    maxLength: number;
    onChange: (index: number, name: string) => void;
};

const ARROW =
    "flex h-10 w-10 items-center justify-center rounded-full border border-ink/15 bg-white text-xl font-bold text-royal transition hover:bg-sand active:translate-y-px";

/**
 * Renames groups one card at a time. The arrows and the lettered chips below move between
 * groups, so a long list is never a wall of boxes. Only the name can change.
 */
export function GroupNameCarousel({ count, names, maxLength, onChange }: Props) {
    const text = strings.dashboard;
    const [at, setAt] = useState(0);
    // Groups can be taken away while this is showing the last one.
    const index = Math.min(at, count - 1);
    const go = (to: number) => setAt((to + count) % count);

    const usualOf = (i: number) => defaultGroupName(i);
    const renamedAt = (i: number) => {
        const shown = (names[i] ?? "").trim();
        return shown !== "" && shown !== usualOf(i);
    };
    const usual = usualOf(index);
    const renamed = renamedAt(index);

    return (
        <section
            aria-roledescription="carousel"
            aria-label={text.groupNames}
            className="space-y-4 rounded-2xl border border-ink/10 bg-white p-4 shadow-card"
        >
            <div className="flex items-center justify-between gap-3">
                <p aria-live="polite" className="text-sm font-semibold text-mist">
                    {text.groupPosition(index + 1, count)}
                </p>
                <div className="flex gap-2">
                    <button
                        type="button"
                        className={ARROW}
                        aria-label={text.previousGroup}
                        onClick={() => go(index - 1)}
                    >
                        <span aria-hidden="true">‹</span>
                    </button>
                    <button
                        type="button"
                        className={ARROW}
                        aria-label={text.nextGroup}
                        onClick={() => go(index + 1)}
                    >
                        <span aria-hidden="true">›</span>
                    </button>
                </div>
            </div>

            {/* Keyed by the group, so each one slides in fresh. */}
            <fieldset
                key={index}
                aria-roledescription="slide"
                aria-label={text.groupPosition(index + 1, count)}
                className="flex animate-rise items-center gap-4"
            >
                <span
                    aria-hidden="true"
                    className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl font-display text-3xl font-bold transition-colors ${
                        renamed ? "bg-royal text-white" : "bg-royal/10 text-royal"
                    }`}
                >
                    {String.fromCharCode(65 + index)}
                </span>
                <div className="min-w-0 flex-1">
                    <input
                        className="w-full border-b-2 border-ink/15 bg-transparent pb-1 font-display text-2xl font-bold transition placeholder:font-normal placeholder:text-mist/60 focus:border-royal-bright focus:outline-none"
                        name={`groupName${index}`}
                        aria-label={text.editGroup(usual)}
                        maxLength={maxLength}
                        placeholder={usual}
                        value={names[index] ?? ""}
                        onChange={(event) => onChange(index, event.target.value)}
                    />
                    <p className="mt-1 text-xs text-mist">
                        {renamed ? text.usuallyNamed(usual) : text.keepAsIs}
                    </p>
                </div>
                {renamed && (
                    <button
                        type="button"
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-mist transition hover:bg-sand hover:text-ink"
                        aria-label={text.keepUsualName(usual)}
                        onClick={() => onChange(index, "")}
                    >
                        <span aria-hidden="true">✕</span>
                    </button>
                )}
            </fieldset>

            <div className="flex flex-wrap gap-1.5">
                {Array.from({ length: count }, (_, i) => (
                    <button
                        // biome-ignore lint/suspicious/noArrayIndexKey: a group is its position.
                        key={i}
                        type="button"
                        aria-label={text.editGroup(usualOf(i))}
                        aria-current={i === index}
                        onClick={() => setAt(i)}
                        className={`flex h-9 w-9 items-center justify-center rounded-full font-display text-sm font-bold transition ${
                            i === index
                                ? "bg-royal text-white shadow-card"
                                : renamedAt(i)
                                  ? "bg-royal/20 text-royal hover:bg-royal/30"
                                  : "bg-sand text-mist hover:bg-ink/10"
                        }`}
                    >
                        {String.fromCharCode(65 + i)}
                    </button>
                ))}
            </div>
        </section>
    );
}
