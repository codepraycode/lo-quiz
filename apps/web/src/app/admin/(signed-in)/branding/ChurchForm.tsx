"use client";

import { button } from "@lo-quiz/ui";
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
                className="w-full rounded-lg border border-ink/20 bg-ink/[0.06] px-3 py-3"
            />
            <div className="flex flex-wrap items-center gap-3">
                <button type="submit" disabled={busy} className={button("primary")}>
                    {busy ? "Saving…" : "Save"}
                </button>
                {state.saved && !busy && <p role="status">Saved.</p>}
                {state.problem && (
                    <p role="alert" className="text-emberink">
                        {state.problem}
                    </p>
                )}
            </div>
        </form>
    );
}
