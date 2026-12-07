"use client";

import { useActionState } from "react";
import { signIn } from "../actions";

const FIELD = "w-full rounded-lg border border-white/25 bg-white/10 px-3 py-3";

export function LoginForm() {
    const [state, action, busy] = useActionState(signIn, { problem: null, email: "" });

    return (
        <form action={action} className="w-full max-w-xs space-y-4">
            <label className="block space-y-1">
                <span>Email</span>
                <input
                    className={FIELD}
                    name="email"
                    type="email"
                    autoComplete="username"
                    defaultValue={state.email}
                    required
                />
            </label>
            <label className="block space-y-1">
                <span>Password</span>
                <input
                    className={FIELD}
                    name="password"
                    type="password"
                    autoComplete="current-password"
                    required
                />
            </label>
            {state.problem && (
                <p role="alert" className="text-coral">
                    {state.problem}
                </p>
            )}
            <button
                type="submit"
                disabled={busy}
                className="w-full rounded-lg bg-gold py-3 font-bold text-night disabled:opacity-60"
            >
                {busy ? "Signing in…" : "Sign in"}
            </button>
        </form>
    );
}
