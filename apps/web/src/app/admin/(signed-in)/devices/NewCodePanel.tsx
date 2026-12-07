"use client";

import { button } from "@lo-quiz/ui";
import { useState, useTransition } from "react";
import { createActivationCode, type NewCode } from "./actions";

const clock = new Intl.DateTimeFormat("en-GB", { timeStyle: "short" });

export function NewCodePanel() {
    const [made, setMade] = useState<NewCode | null>(null);
    const [busy, start] = useTransition();

    function make() {
        start(async () => {
            try {
                setMade(await createActivationCode());
            } catch {
                setMade({ problem: "Couldn't make a code. Check your connection and try again." });
            }
        });
    }

    return (
        <div className="space-y-3 rounded-2xl border border-ink/10 bg-white p-5 shadow-card">
            <p>
                To add a laptop, make a code, then type it into the laptop's game dashboard within
                15 minutes.
            </p>
            <button type="button" onClick={make} disabled={busy} className={button("primary")}>
                {busy ? "Making…" : "New activation code"}
            </button>
            {made && "code" in made && (
                <div role="status">
                    <p className="font-mono text-4xl font-bold tracking-widest text-goldink">
                        {made.code.slice(0, 4)} {made.code.slice(4)}
                    </p>
                    <p className="text-sm text-mist">
                        Works once, until {clock.format(made.expiresAt)}. It isn't shown again.
                    </p>
                </div>
            )}
            {made && "problem" in made && (
                <p role="alert" className="text-emberink">
                    {made.problem}
                </p>
            )}
        </div>
    );
}
