"use client";

import { type ReactNode, useId, useState } from "react";

type Props = {
    title: string;
    /** Small words beside the title: "3 joined". */
    hint?: ReactNode;
    /** Whether it starts open on a phone. On a laptop it is always open. */
    defaultOpen?: boolean;
    className?: string;
    /** Extra classes for the part that opens and closes. */
    bodyClassName?: string;
    children: ReactNode;
};

/**
 * A panel for the dashboards. On a phone its title is a button that opens and closes it, so a long
 * page can be folded down to what is needed. From laptop width up it is a plain panel that is
 * always open, with no button.
 */
export function Collapsible({
    title,
    hint,
    defaultOpen = false,
    className = "",
    bodyClassName = "",
    children,
}: Props) {
    const [open, setOpen] = useState(defaultOpen);
    const id = useId();

    return (
        <section className={`rounded-2xl border border-ink/10 bg-white shadow-card ${className}`}>
            <h2 className="lg:hidden">
                <button
                    type="button"
                    aria-expanded={open}
                    aria-controls={id}
                    onClick={() => setOpen((was) => !was)}
                    className="flex min-h-14 w-full items-center justify-between gap-3 rounded-2xl px-3 py-3 text-left sm:px-4"
                >
                    <span className="font-display text-lg font-bold">{title}</span>
                    <span className="flex items-center gap-2 text-sm font-semibold text-mist">
                        {hint}
                        <svg
                            aria-hidden="true"
                            viewBox="0 0 20 20"
                            className={`h-5 w-5 transition-transform ${open ? "rotate-180" : ""}`}
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        >
                            <path d="m5 7.5 5 5 5-5" />
                        </svg>
                    </span>
                </button>
            </h2>
            <h2 className="hidden items-baseline justify-between gap-3 px-5 pt-5 font-display text-lg font-bold lg:flex">
                {title}
                {hint !== undefined && (
                    <span className="text-sm font-semibold text-mist">{hint}</span>
                )}
            </h2>
            <div
                id={id}
                className={`${open ? "block" : "hidden"} border-t border-ink/10 p-3 sm:p-4 lg:block lg:border-0 lg:px-5 lg:pb-5 lg:pt-3 ${bodyClassName}`}
            >
                {children}
            </div>
        </section>
    );
}
