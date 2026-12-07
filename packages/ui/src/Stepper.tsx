"use client";

import { useState } from "react";

const BUTTON =
    "flex w-12 shrink-0 items-center justify-center text-2xl font-bold leading-none text-royal transition hover:bg-sand active:bg-sand disabled:cursor-default disabled:text-ink/25 disabled:hover:bg-transparent";

export type StepperProps = {
    value: number;
    onChange: (value: number) => void;
    min: number;
    max: number;
    step?: number;
    /** What the number is, for screen readers: "Number of groups". */
    label: string;
    /** Shown after the number: "seconds". */
    unit?: string;
    id?: string;
    /** Sends the number with a plain form. */
    name?: string;
    disabled?: boolean;
    invalid?: boolean;
};

/**
 * A number with − and + buttons either side. Tapping is quicker than a drop-down for small
 * numbers, and the number can still be typed. It never goes outside `min` and `max`.
 */
export function Stepper({
    value,
    onChange,
    min,
    max,
    step = 1,
    label,
    unit,
    id,
    name,
    disabled,
    invalid,
}: StepperProps) {
    // What is being typed, until the box is left: so it can be empty on the way to a new number.
    const [draft, setDraft] = useState<string | null>(null);
    const go = (next: number) => {
        setDraft(null);
        onChange(Math.min(max, Math.max(min, next)));
    };

    return (
        <fieldset
            aria-label={label}
            className={`flex h-12 items-stretch overflow-hidden rounded-xl border bg-white text-ink shadow-card transition focus-within:border-royal-bright focus-within:ring-4 focus-within:ring-royal-bright/15 ${
                invalid ? "border-ember" : "border-ink/20"
            } ${disabled ? "opacity-50" : ""}`}
        >
            <button
                type="button"
                className={BUTTON}
                aria-label={`Less: ${label}`}
                disabled={disabled || value <= min}
                onClick={() => go(value - step)}
            >
                <span aria-hidden="true">−</span>
            </button>
            <span className="flex min-w-0 flex-1 items-center justify-center gap-1.5 border-x border-ink/10 px-2">
                <input
                    id={id}
                    name={name}
                    type="number"
                    inputMode="numeric"
                    min={min}
                    max={max}
                    step={step}
                    aria-label={label}
                    aria-invalid={invalid}
                    disabled={disabled}
                    value={draft ?? value}
                    className="w-12 bg-transparent text-center font-display text-xl font-bold tabular-nums focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                    onChange={(event) => {
                        setDraft(event.target.value);
                        const typed = event.target.valueAsNumber;
                        if (Number.isInteger(typed) && typed >= min && typed <= max) {
                            onChange(typed);
                        }
                    }}
                    onBlur={() => setDraft(null)}
                />
                {unit && <span className="text-sm font-medium text-mist">{unit}</span>}
            </span>
            <button
                type="button"
                className={BUTTON}
                aria-label={`More: ${label}`}
                disabled={disabled || value >= max}
                onClick={() => go(value + step)}
            >
                <span aria-hidden="true">+</span>
            </button>
        </fieldset>
    );
}
