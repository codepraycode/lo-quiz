"use client";

import { button, FIELD, LABEL, NOTICE_BAD } from "@lo-quiz/ui";
import { useActionState } from "react";
import { signIn } from "../actions";

export function LoginForm() {
    const [state, action, busy] = useActionState(signIn, { problem: null, email: "" });

    return (
        <form action={action} className="w-full space-y-5">
            <label className={LABEL}>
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
            <label className={LABEL}>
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
                <p role="alert" className={NOTICE_BAD}>
                    {state.problem}
                </p>
            )}
            <button type="submit" disabled={busy} className={`${button("primary", "lg")} w-full`}>
                {busy ? "Signing in…" : "Sign in"}
            </button>
        </form>
    );
}
