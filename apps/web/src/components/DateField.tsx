"use client";

import { FIELD, Icon, IconField } from "@lo-quiz/ui";
import { type ComponentProps, useEffect, useState } from "react";
import { dateText, longDate, sunday, today } from "@/lib/dates";

type Props = Omit<ComponentProps<"input">, "type" | "value" | "defaultValue" | "onChange"> & {
    defaultValue: string;
};

const short = new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
});

/**
 * A date box for the day a quiz is played. It is still the browser's own date picker, which is
 * the easiest one on a phone, with a calendar icon, the date said in words underneath, and a
 * tap for today and the next two Sundays (when Sunday School is).
 */
export function DateField({ defaultValue, className = "", ...input }: Props) {
    const [value, setValue] = useState(defaultValue);
    // Which day it is comes from this computer, so the buttons wait until the page is in the browser.
    const [picks, setPicks] = useState<{ label: string; date: string }[]>([]);
    useEffect(() => {
        const now = today();
        const days = [
            { label: "Today", date: dateText(now) },
            ...[sunday(now), sunday(now, 1), sunday(now, 2)]
                .map((day) => ({ label: short.format(day).replace(",", ""), date: dateText(day) }))
                .filter((pick) => pick.date !== dateText(now)),
        ];
        setPicks(days.slice(0, 3));
    }, []);

    const said = longDate(value);

    return (
        <div className="space-y-2">
            <IconField icon={<Icon name="calendar" />}>
                <input
                    {...input}
                    type="date"
                    value={value}
                    onChange={(event) => setValue(event.target.value)}
                    className={`${FIELD} pl-11 ${className}`}
                />
            </IconField>
            <div className="flex flex-wrap items-center gap-1.5">
                {picks.map((pick) => (
                    <button
                        key={pick.date}
                        type="button"
                        aria-pressed={value === pick.date}
                        onClick={() => setValue(pick.date)}
                        className={`rounded-full border px-3 py-1 text-sm font-semibold transition ${
                            value === pick.date
                                ? "border-royal bg-royal text-white"
                                : "border-ink/15 bg-white text-ink hover:border-royal/40 hover:bg-royal/10"
                        }`}
                    >
                        {pick.label}
                    </button>
                ))}
            </div>
            <p aria-live="polite" className="min-h-[1.25rem] text-sm font-semibold text-royal">
                {said}
            </p>
        </div>
    );
}
