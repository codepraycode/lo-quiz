type Props<T extends string> = {
    /** What is being chosen, for screen readers: "After each question show". */
    label: string;
    name: string;
    value: T;
    options: readonly { value: T; label: string }[];
    onChange: (value: T) => void;
    disabled?: boolean;
    /** Grid columns for a long list, e.g. "grid-cols-2 sm:grid-cols-4". By default one row. */
    columns?: string;
};

/** A few choices side by side, one picked: better than a drop-down when there are only two to four. */
export function Segmented<T extends string>({
    label,
    name,
    value,
    options,
    onChange,
    disabled,
    columns = "auto-cols-fr grid-flow-col",
}: Props<T>) {
    return (
        <div
            role="radiogroup"
            aria-label={label}
            className={`grid ${columns} gap-1 rounded-xl border border-ink/10 bg-sand p-1 ${
                disabled ? "opacity-50" : ""
            }`}
        >
            {options.map((option) => (
                <label key={option.value} className="flex min-w-0">
                    <input
                        type="radio"
                        name={name}
                        value={option.value}
                        checked={value === option.value}
                        disabled={disabled}
                        className="peer sr-only"
                        onChange={() => onChange(option.value)}
                    />
                    <span className="flex min-h-10 w-full cursor-pointer items-center justify-center rounded-lg px-2 text-center text-sm font-semibold leading-tight text-mist transition peer-checked:bg-white peer-checked:text-ink peer-checked:shadow-card peer-disabled:cursor-default peer-focus-visible:outline peer-focus-visible:outline-[3px] peer-focus-visible:outline-offset-1 peer-focus-visible:outline-royal-bright">
                        {option.label}
                    </span>
                </label>
            ))}
        </div>
    );
}
