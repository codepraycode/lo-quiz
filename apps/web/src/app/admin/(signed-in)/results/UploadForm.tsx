"use client";

import { button, FIELD } from "@lo-quiz/ui";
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
                    className={`${FIELD} cursor-pointer file:mr-3 file:cursor-pointer file:rounded-lg file:border-0 file:bg-royal file:px-3 file:py-1.5 file:font-semibold file:text-white`}
                />
            </label>
            <button type="submit" disabled={pending} className={button("primary")}>
                {pending ? "Uploading…" : "Upload"}
            </button>
            {state && (
                <p role="status" className={state.ok ? "text-goldink" : "text-emberink"}>
                    {state.message}
                </p>
            )}
        </form>
    );
}
