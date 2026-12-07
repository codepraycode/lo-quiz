type Props = {
    label: string;
    /** A line of small print under the label. */
    hint?: string;
    checked: boolean;
    onChange: (checked: boolean) => void;
    name?: string;
    disabled?: boolean;
};

/** An on/off switch on its own row. The whole row can be tapped. */
export function Toggle({ label, hint, checked, onChange, name, disabled }: Props) {
    return (
        <label
            className={`flex min-h-14 items-center justify-between gap-4 rounded-xl border border-ink/10 bg-white px-4 py-2.5 shadow-card ${
                disabled ? "opacity-50" : "cursor-pointer"
            }`}
        >
            <span className="min-w-0">
                <span className="block font-semibold text-ink">{label}</span>
                {hint && <span className="block text-sm text-mist">{hint}</span>}
            </span>
            <input
                type="checkbox"
                role="switch"
                aria-checked={checked}
                name={name}
                checked={checked}
                disabled={disabled}
                className="peer sr-only"
                onChange={(event) => onChange(event.target.checked)}
            />
            <span
                aria-hidden="true"
                className="relative h-7 w-12 shrink-0 rounded-full bg-ink/20 transition-colors after:absolute after:left-1 after:top-1 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:bg-leaf peer-checked:after:translate-x-5 peer-focus-visible:outline peer-focus-visible:outline-[3px] peer-focus-visible:outline-offset-2 peer-focus-visible:outline-royal-bright"
            />
        </label>
    );
}
