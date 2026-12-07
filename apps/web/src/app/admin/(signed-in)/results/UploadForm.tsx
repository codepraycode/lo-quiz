"use client";

import { useActionState } from "react";
import { type UploadState, uploadResults } from "./actions";

export function UploadForm() {
    const [state, action, pending] = useActionState<UploadState, FormData>(uploadResults, null);

    return (
        <form action={action} className="space-y-3">
            <label className="block space-y-1">
                <span>Results file</span>
                <input
                    type="file"
                    name="file"
                    accept=".json,application/json"
                    required
                    className="block w-full"
                />
            </label>
            <button
                type="submit"
                disabled={pending}
                className="rounded-lg bg-gold px-4 py-2 font-semibold text-night disabled:opacity-50"
            >
                {pending ? "Uploading…" : "Upload"}
            </button>
            {state && (
                <p role="status" className={state.ok ? "text-gold" : "text-coral"}>
                    {state.message}
                </p>
            )}
        </form>
    );
}
