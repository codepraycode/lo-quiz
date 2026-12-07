"use client";

import { button, Icon, type IconButtonLook, type IconName, iconButton } from "@lo-quiz/ui";
import { type ReactNode, useState, useTransition } from "react";

type Props = {
    /** A server action: what went wrong, or null. */
    action: () => Promise<string | null>;
    /** The words on the button. With `icon` they are not drawn, only read out and shown on hover. */
    children: ReactNode;
    /** The one thing this part of the page is for. */
    primary?: boolean;
    disabled?: boolean;
    /** Names the button for screen readers, where several share a word. */
    label?: string;
    /** Asked first, for something that can't be taken back. */
    confirm?: string;
    /** Shows a square icon button instead of a button with words. */
    icon?: IconName;
    /** How an icon button looks: yes (approve), no (reject), or soft. */
    look?: IconButtonLook;
};

export function ActionButton(props: Props) {
    const { action, children, primary, disabled, label, confirm, icon, look } = props;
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

    // An icon has no words, so its name comes from `label`, or from the words it would have had.
    const name = label ?? (typeof children === "string" ? children : undefined);

    return (
        <span className="inline-flex flex-wrap items-center gap-2">
            <button
                type="button"
                onClick={run}
                disabled={busy || disabled}
                aria-label={icon ? name : label}
                title={icon ? name : undefined}
                className={icon ? iconButton(look) : primary ? button("primary") : button("soft")}
            >
                {icon ? <Icon name={icon} /> : children}
            </button>
            {problem && (
                <span role="alert" className="text-emberink">
                    {problem}
                </span>
            )}
        </span>
    );
}
