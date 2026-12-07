"use client";

import { button, FIELD, Icon, IconField, iconButton } from "@lo-quiz/ui";
import { useEffect, useState, useTransition } from "react";
import { atNigerianHour, cutoffText, longCutoff } from "@/lib/dates";

const INPUT = FIELD;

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
        <div className="flex gap-2">
            <input
                readOnly
                value={url}
                aria-label="Link for teachers"
                className={`${INPUT} min-w-0 flex-1`}
                onFocus={(event) => event.target.select()}
            />
            <button type="button" className={button("soft")} onClick={copy}>
                <Icon name={copied ? "check" : "copy"} />
                {copied ? "Copied" : "Copy"}
            </button>
        </div>
    );
}

type CutoffProps = {
    value: string;
    save: (typed: string) => Promise<string | null>;
    /** The day the quiz is played ("2026-12-13"), for a cut-off the evening before. */
    quizDate?: string;
};

const HOUR_MS = 60 * 60 * 1000;

export function CutoffForm({ value, save, quizDate }: CutoffProps) {
    const [typed, setTyped] = useState(value);
    const [busy, start] = useTransition();
    const [note, setNote] = useState<{ text: string; failed: boolean } | null>(null);
    // Quick picks count from the time now, which only the browser knows.
    const [picks, setPicks] = useState<{ label: string; value: string }[]>([]);
    useEffect(() => {
        const now = Date.now();
        const list = [
            { label: "In 24 hours", value: cutoffText(now + 24 * HOUR_MS) },
            { label: "In 3 days", value: cutoffText(now + 72 * HOUR_MS) },
            { label: "In a week", value: cutoffText(now + 168 * HOUR_MS) },
        ];
        if (quizDate) {
            const eve = atNigerianHour(
                new Date(Date.parse(`${quizDate}T00:00:00Z`) - 24 * HOUR_MS),
                18,
            );
            // 6 pm the day before the quiz, if that is still ahead.
            if (Date.parse(`${eve}:00+01:00`) > now) {
                list.unshift({ label: "Eve of the quiz, 6 pm", value: eve });
            }
        }
        setPicks(list);
    }, [quizDate]);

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

    const said = longCutoff(typed);

    return (
        <div className="space-y-2">
            <label htmlFor="cutoff" className="block font-semibold">
                Cut-off, Nigerian time <span className="font-normal text-mist">(optional)</span>
            </label>
            <div className="flex gap-2">
                <div className="min-w-0 flex-1">
                    <IconField icon={<Icon name="clock" />}>
                        <input
                            id="cutoff"
                            type="datetime-local"
                            value={typed}
                            className={`${INPUT} pl-11`}
                            onChange={(event) => {
                                setTyped(event.target.value);
                                setNote(null);
                            }}
                        />
                    </IconField>
                </div>
                {typed !== "" && (
                    <button
                        type="button"
                        className={iconButton("no")}
                        disabled={busy}
                        aria-label="Remove the cut-off"
                        title="Remove the cut-off"
                        // Takes the cut-off away at once; a new one is set with Save.
                        onClick={() => submit("")}
                    >
                        <Icon name="x" />
                    </button>
                )}
            </div>
            <div className="flex flex-wrap gap-1.5">
                {picks.map((pick) => (
                    <button
                        key={pick.label}
                        type="button"
                        aria-pressed={typed === pick.value}
                        onClick={() => {
                            setTyped(pick.value);
                            setNote(null);
                        }}
                        className={`rounded-full border px-3 py-1 text-sm font-semibold transition ${
                            typed === pick.value
                                ? "border-royal bg-royal text-white"
                                : "border-ink/15 bg-white text-ink hover:border-royal/40 hover:bg-royal/10"
                        }`}
                    >
                        {pick.label}
                    </button>
                ))}
            </div>
            <p aria-live="polite" className="text-sm text-mist">
                {said
                    ? `Teachers can send questions until ${said}.`
                    : "No cut-off: teachers can send questions until you close it."}
            </p>
            <div className="flex flex-wrap items-center gap-2">
                <button
                    type="button"
                    className={button("primary", "sm")}
                    disabled={busy || typed === value}
                    onClick={() => submit(typed)}
                >
                    <Icon name="save" className="h-4 w-4" />
                    Save cut-off
                </button>
                {note && (
                    <span role="status" className={note.failed ? "text-emberink" : "text-leafink"}>
                        {note.text}
                    </span>
                )}
            </div>
        </div>
    );
}
