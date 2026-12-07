import { parseScripture, scriptureReferences } from "@lo-quiz/shared";
import type { ReactNode } from "react";

/** Where it sits: on paper (pages, phones, the dashboard) or on the dark stage (the TV). */
export type ScriptureTone = "paper" | "stage";

/** A small open book. It marks a reference as scripture without relying on colour. */
export function BookIcon({ className = "" }: { className?: string }) {
    return (
        <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={className}
        >
            <path d="M3.5 5.5c3 0 5.3.7 8.5 2.2 3.2-1.5 5.5-2.2 8.5-2.2v12.5c-3 0-5.3.7-8.5 2.2-3.2-1.5-5.5-2.2-8.5-2.2z" />
            <path d="M12 7.7v12.5" />
        </svg>
    );
}

const LOOK: Record<ScriptureTone, string> = {
    paper: "bg-gold/15 text-goldink ring-1 ring-gold/45",
    stage: "bg-gold/20 text-gold ring-1 ring-gold/50",
};

/**
 * One recognised reference, as a small pill with a book. Sized in `em`, so it scales with the
 * text around it: the same piece reads on a phone and across a room.
 */
export function ScriptureChip({ label, tone = "paper" }: { label: string; tone?: ScriptureTone }) {
    return (
        <span
            className={`mx-[0.1em] inline-flex items-center gap-[0.35em] whitespace-nowrap rounded-full px-[0.6em] py-[0.06em] align-middle text-[0.92em] font-semibold ${LOOK[tone]}`}
        >
            <BookIcon className="h-[0.9em] w-[0.9em] shrink-0" />
            {label}
        </span>
    );
}

/** Text with every Bible reference in it shown as a chip. The rest is left exactly as typed. */
export function ScriptureText({ text, tone = "paper" }: { text: string; tone?: ScriptureTone }) {
    const parts = parseScripture(text);
    return (
        <>
            {parts.map((part, index) =>
                part.kind === "reference" ? (
                    // biome-ignore lint/suspicious/noArrayIndexKey: parts are in one fixed order.
                    <ScriptureChip key={index} label={part.reference.label} tone={tone} />
                ) : (
                    // biome-ignore lint/suspicious/noArrayIndexKey: parts are in one fixed order.
                    <span key={index}>{part.text}</span>
                ),
            )}
        </>
    );
}

/** A memory verse: set apart as a quotation, with any reference in it shown as a chip. */
export function ScriptureVerse({
    text,
    tone = "paper",
    label,
}: {
    text: string;
    tone?: ScriptureTone;
    /** A name for it, such as "Memory verse". */
    label?: ReactNode;
}) {
    const stage = tone === "stage";
    return (
        <figure
            className={`relative space-y-1 rounded-2xl border-l-4 border-gold py-3 pl-5 pr-4 ${
                stage ? "bg-white/10" : "bg-gold/10"
            }`}
        >
            {label && (
                <figcaption
                    className={`text-xs font-bold uppercase tracking-[0.18em] ${stage ? "text-gold" : "text-goldink"}`}
                >
                    {label}
                </figcaption>
            )}
            <blockquote className="break-words font-serif text-[1.05em] italic leading-relaxed">
                <ScriptureText text={text} tone={tone} />
            </blockquote>
        </figure>
    );
}

/**
 * Under a box where a Bible reference is typed: what was recognised, as chips. Nothing is ever
 * refused; what is not recognised is shown as typed.
 */
export function ScriptureHint({ text, className = "" }: { text: string; className?: string }) {
    const found = scriptureReferences(text);
    const typed = text.trim().length > 0;
    return (
        <p
            aria-live="polite"
            className={`flex min-h-[1.75rem] flex-wrap items-center gap-x-2 gap-y-1 text-sm text-mist ${className}`}
        >
            {found.length > 0 ? (
                <>
                    <span>Recognised:</span>
                    {found.map((reference, index) => (
                        // biome-ignore lint/suspicious/noArrayIndexKey: the same reference can appear twice.
                        <ScriptureChip key={index} label={reference.label} />
                    ))}
                </>
            ) : typed ? (
                <span>Shown as typed. Try a form like John 3:16 or 1 Cor 13:4–7.</span>
            ) : null}
        </p>
    );
}
