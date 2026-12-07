"use client";

import { useActionState } from "react";
import { saveChurchName } from "./actions";

export function ChurchForm({ name }: { name: string }) {
    const [state, submit, busy] = useActionState(saveChurchName, {
        name,
        problem: null,
        saved: false,
    });

    return (
        <form action={submit} className="mt-4 space-y-3">
            <label htmlFor="churchName" className="block">
                Church name
            </label>
            {/* React resets a form after its action, to `defaultValue`. */}
            <input
                id="churchName"
                name="churchName"
                defaultValue={state.name}
                required
                aria-invalid={state.problem !== null}
                className="w-full rounded-lg border border-white/25 bg-white/10 px-3 py-3"
            />
            <div className="flex flex-wrap items-center gap-3">
                <button
                    type="submit"
                    disabled={busy}
                    className="rounded-lg bg-gold px-5 py-3 font-bold text-night disabled:opacity-60"
                >
                    {busy ? "Saving…" : "Save"}
                </button>
                {state.saved && !busy && <p role="status">Saved.</p>}
                {state.problem && (
                    <p role="alert" className="text-coral">
                        {state.problem}
                    </p>
                )}
            </div>
        </form>
    );
}
