"use client";

import { button } from "@lo-quiz/ui";
import { useState, useTransition } from "react";

type Props = { when: string; remove: () => Promise<string | null> };

export function DeleteGameButton({ when, remove }: Props) {
    const [busy, start] = useTransition();
    const [problem, setProblem] = useState<string | null>(null);

    function run() {
        const warning =
            `Delete the game played ${when}? Every name, phone number, answer and score from it ` +
            "is erased from the cloud, and its transcripts and reports go too. This can't be undone.";
        if (!window.confirm(warning)) return;
        start(async () => {
            try {
                setProblem(await remove());
            } catch {
                setProblem("Couldn't delete it. Check your connection and try again.");
            }
        });
    }

    return (
        <div className="space-y-1">
            <button type="button" onClick={run} disabled={busy} className={button("soft", "sm")}>
                {busy ? "Deleting…" : "Delete this game's results"}
            </button>
            {problem && (
                <p role="alert" className="text-emberink">
                    {problem}
                </p>
            )}
        </div>
    );
}
