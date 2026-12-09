"use client";

import { button } from "@lo-quiz/ui";
import { useState, useTransition } from "react";

type Props = { name: string; revoke: () => Promise<string | null> };

export function RevokeButton({ name, revoke }: Props) {
    const [busy, start] = useTransition();
    const [problem, setProblem] = useState<string | null>(null);

    function run() {
        const warning = `Revoke ${name}? This can't be undone. That computer will never be able to run Lo! Quiz again.`;
        if (!window.confirm(warning)) return;
        start(async () => {
            try {
                setProblem(await revoke());
            } catch {
                setProblem("Couldn't revoke it. Check your connection and try again.");
            }
        });
    }

    return (
        <span className="inline-flex flex-wrap items-center gap-2">
            <button
                type="button"
                onClick={run}
                disabled={busy}
                aria-label={`Revoke ${name}`}
                className={button("soft", "sm")}
            >
                Revoke
            </button>
            {problem && (
                <span role="alert" className="text-emberink">
                    {problem}
                </span>
            )}
        </span>
    );
}
