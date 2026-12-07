"use client";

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
        <div className="space-y-3 rounded-lg border border-white/15 p-4">
            <p>
                To add a laptop, make a code, then type it into the laptop's game dashboard within
                15 minutes.
            </p>
            <button
                type="button"
                onClick={make}
                disabled={busy}
                className="rounded-lg bg-gold px-4 py-2 font-bold text-night disabled:opacity-60"
            >
                {busy ? "Making…" : "New activation code"}
            </button>
            {made && "code" in made && (
                <div role="status">
                    <p className="font-mono text-4xl font-bold tracking-widest text-gold">
                        {made.code.slice(0, 4)} {made.code.slice(4)}
                    </p>
                    <p className="text-sm opacity-70">
                        Works once, until {clock.format(made.expiresAt)}. It isn't shown again.
                    </p>
                </div>
            )}
            {made && "problem" in made && (
                <p role="alert" className="text-coral">
                    {made.problem}
                </p>
            )}
        </div>
    );
}
