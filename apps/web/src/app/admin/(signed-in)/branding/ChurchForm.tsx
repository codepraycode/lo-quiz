"use client";

import { button, FIELD } from "@lo-quiz/ui";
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
                className={FIELD}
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
