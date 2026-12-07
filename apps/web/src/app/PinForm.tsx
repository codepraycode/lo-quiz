"use client";

import { joinStatusSchema, normaliseGamePin } from "@lo-quiz/shared";
import { button, CARD, FIELD, NOTICE_BAD } from "@lo-quiz/ui";
import { type FormEvent, useEffect, useId, useRef, useState } from "react";
import { QuizCard } from "./join/QuizCard";

type Quizzes = ReturnType<typeof joinStatusSchema.parse>["quizzes"];
type Result =
    | { kind: "idle" }
    | { kind: "checking" }
    | { kind: "found"; quizzes: Quizzes }
    | { kind: "problem"; text: string };

/** `482913` is shown as `482 913`, which is how the TV shows it. */
const spaced = (digits: string) =>
    digits.length > 3 ? `${digits.slice(0, 3)} ${digits.slice(3)}` : digits;

/** The game PIN box: type the six digits from the TV, and the way into that quiz appears. */
export function PinForm() {
    const [typed, setTyped] = useState("");
    const [result, setResult] = useState<Result>({ kind: "idle" });
    const hint = useId();
    const found = useRef<HTMLDivElement>(null);

    // The way in may be below the screen on a phone: bring it into view.
    useEffect(() => {
        if (result.kind === "found")
            found.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }, [result.kind]);

    const pin = normaliseGamePin(typed);

    async function look(event: FormEvent) {
        event.preventDefault();
        if (!pin) return;
        setResult({ kind: "checking" });
        try {
            const response = await fetch(`/api/join/pin/${pin}`);
            const found = joinStatusSchema.parse(await response.json());
            setResult(
                found.quizzes.length > 0
                    ? { kind: "found", quizzes: found.quizzes }
                    : {
                          kind: "problem",
                          text: "No live quiz has that PIN. Check the TV and try again.",
                      },
            );
        } catch {
            setResult({
                kind: "problem",
                text: "Couldn't reach the internet. Check your connection and try again.",
            });
        }
    }

    return (
        <div className="space-y-4">
            <form onSubmit={look} className={`${CARD} space-y-4 p-5 sm:p-6`} noValidate>
                <div>
                    <label htmlFor="game-pin" className="font-display text-xl font-bold">
                        Enter game PIN
                    </label>
                    <p id={hint} className="mt-1 text-sm text-mist">
                        Six digits, shown on the TV.
                    </p>
                </div>
                <input
                    id="game-pin"
                    name="pin"
                    className={`${FIELD} py-4 text-center font-display text-4xl font-bold tracking-[0.25em] placeholder:tracking-[0.25em]`}
                    inputMode="numeric"
                    pattern="[0-9 ]*"
                    autoComplete="off"
                    autoCorrect="off"
                    placeholder="000 000"
                    maxLength={7}
                    aria-describedby={hint}
                    value={typed}
                    onChange={(event) => {
                        const digits = event.target.value.replace(/\D/g, "").slice(0, 6);
                        setTyped(spaced(digits));
                        setResult({ kind: "idle" });
                    }}
                />
                <button
                    type="submit"
                    disabled={!pin || result.kind === "checking"}
                    className={`${button("primary", "lg")} w-full`}
                >
                    {result.kind === "checking" ? "Looking…" : "Join"}
                </button>
                {result.kind === "problem" && (
                    <p role="alert" className={NOTICE_BAD}>
                        {result.text}
                    </p>
                )}
            </form>

            {result.kind === "found" && (
                <div ref={found} className="space-y-4">
                    {result.quizzes.map((quiz) => (
                        <QuizCard key={`${quiz.localUrl} ${quiz.title}`} quiz={quiz} />
                    ))}
                </div>
            )}
        </div>
    );
}
