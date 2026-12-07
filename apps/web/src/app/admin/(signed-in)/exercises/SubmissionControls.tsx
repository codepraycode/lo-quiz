"use client";

import { useEffect, useState, useTransition } from "react";

const INPUT = "min-w-0 rounded-lg border border-white/25 bg-white/10 px-3 py-2 [color-scheme:dark]";
const BUTTON = "rounded-lg bg-white/15 px-4 py-2 disabled:opacity-50";

/** The link to send to teachers. */
export function SubmissionLink({ path }: { path: string }) {
    // The site's own address is only known in the browser.
    const [url, setUrl] = useState(path);
    const [copied, setCopied] = useState(false);
    useEffect(() => {
        setUrl(`${window.location.origin}${path}`);
        setCopied(false);
    }, [path]);

    async function copy() {
        // Blocked on some browsers: the box can still be selected by hand.
        await navigator.clipboard?.writeText(url).then(
            () => setCopied(true),
            () => {},
        );
    }

    return (
        <div className="flex flex-wrap gap-2">
            <input
                readOnly
                value={url}
                aria-label="Link for teachers"
                className={`${INPUT} flex-1`}
                onFocus={(event) => event.target.select()}
            />
            <button type="button" className={BUTTON} onClick={copy}>
                {copied ? "Copied" : "Copy"}
            </button>
        </div>
    );
}

type CutoffProps = { value: string; save: (typed: string) => Promise<string | null> };

export function CutoffForm({ value, save }: CutoffProps) {
    const [typed, setTyped] = useState(value);
    const [busy, start] = useTransition();
    const [note, setNote] = useState<{ text: string; failed: boolean } | null>(null);

    function submit(next: string) {
        setTyped(next);
        setNote(null);
        start(async () => {
            const failed = await save(next).catch(
                () => "Couldn't save. Check your connection and try again.",
            );
            setNote({ text: failed ?? "Saved.", failed: failed !== null });
        });
    }

    return (
        <div className="space-y-1">
            <label htmlFor="cutoff" className="block">
                Cut-off, Nigerian time (optional)
            </label>
            <div className="flex flex-wrap items-center gap-2">
                <input
                    id="cutoff"
                    type="datetime-local"
                    value={typed}
                    className={INPUT}
                    onChange={(event) => {
                        setTyped(event.target.value);
                        setNote(null);
                    }}
                />
                <button
                    type="button"
                    className={BUTTON}
                    disabled={busy}
                    onClick={() => submit(typed)}
                >
                    Save cut-off
                </button>
                {value !== "" && (
                    <button
                        type="button"
                        className={BUTTON}
                        disabled={busy}
                        onClick={() => submit("")}
                    >
                        Clear
                    </button>
                )}
                {note && (
                    <span role="status" className={note.failed ? "text-coral" : ""}>
                        {note.text}
                    </span>
                )}
            </div>
        </div>
    );
}
