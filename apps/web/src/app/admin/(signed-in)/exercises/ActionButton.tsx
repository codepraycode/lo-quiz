"use client";

import { button } from "@lo-quiz/ui";
import { type ReactNode, useState, useTransition } from "react";

type Props = {
    /** A server action: what went wrong, or null. */
    action: () => Promise<string | null>;
    children: ReactNode;
    /** The one thing this part of the page is for. */
    primary?: boolean;
    disabled?: boolean;
    /** Names the button for screen readers, where several share a word. */
    label?: string;
    /** Asked first, for something that can't be taken back. */
    confirm?: string;
};

export function ActionButton(props: Props) {
    const { action, children, primary, disabled, label, confirm } = props;
    const [busy, start] = useTransition();
    const [problem, setProblem] = useState<string | null>(null);

    function run() {
        if (confirm && !window.confirm(confirm)) return;
        setProblem(null);
        start(async () => {
            try {
                setProblem(await action());
            } catch {
                setProblem("Couldn't save. Check your connection and try again.");
            }
        });
    }

    return (
        <span className="inline-flex flex-wrap items-center gap-2">
            <button
                type="button"
                onClick={run}
                disabled={busy || disabled}
                aria-label={label}
                className={primary ? button("primary") : button("soft")}
            >
                {children}
            </button>
            {problem && (
                <span role="alert" className="text-emberink">
                    {problem}
                </span>
            )}
        </span>
    );
}
