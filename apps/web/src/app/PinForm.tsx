"use client";

import { GAME_PIN_LENGTH, joinStatusSchema, normaliseGamePin } from "@lo-quiz/shared";
import { button, NOTICE_BAD } from "@lo-quiz/ui";
import { type FormEvent, useEffect, useId, useRef, useState } from "react";
import { QuizCard } from "./join/QuizCard";

type Quizzes = ReturnType<typeof joinStatusSchema.parse>["quizzes"];
type Result =
    | { kind: "idle" }
    | { kind: "checking" }
    | { kind: "found"; quizzes: Quizzes }
    | { kind: "problem"; text: string };

const CELLS = Array.from({ length: GAME_PIN_LENGTH }, (_, index) => index);

/**
 * The game PIN box: a ticket with six cells. One real text box sits invisibly over them, so a
 * phone's number pad, pasting and a screen reader all just work.
 */
export function PinForm() {
    const [digits, setDigits] = useState("");
    const [focused, setFocused] = useState(false);
    const [result, setResult] = useState<Result>({ kind: "idle" });
    const hint = useId();
    const found = useRef<HTMLDivElement>(null);

    const pin = normaliseGamePin(digits);

    // The way in may be below the screen on a phone: bring it into view.
    useEffect(() => {
        if (result.kind === "found") {
            found.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }
    }, [result.kind]);

    async function look(event: FormEvent) {
        event.preventDefault();
        if (!pin) return;
        setResult({ kind: "checking" });
        try {
            const response = await fetch(`/api/join/pin/${pin}`);
            const list = joinStatusSchema.parse(await response.json());
            setResult(
                list.quizzes.length > 0
                    ? { kind: "found", quizzes: list.quizzes }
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
            <form
                onSubmit={look}
                className="overflow-hidden rounded-3xl bg-white text-ink shadow-raised"
                noValidate
            >
                <div className="flex items-center justify-between bg-goldleaf px-5 py-2.5 text-xs font-bold uppercase tracking-[0.18em]">
                    <span>Game PIN</span>
                    <span aria-hidden="true">Admit one</span>
                </div>
                <div className="space-y-4 p-5 sm:p-6">
                    <div>
                        <label htmlFor="game-pin" className="font-display text-xl font-bold">
                            Enter the PIN from the TV
                        </label>
                        <p id={hint} className="mt-1 text-sm text-mist">
                            Six digits. In the room, join its Wi-Fi first.
                        </p>
                    </div>
                    <div className="relative">
                        <div aria-hidden="true" className="grid grid-cols-6 gap-2">
                            {CELLS.map((cell) => {
                                const active = focused && cell === Math.min(digits.length, 5);
                                return (
                                    <span
                                        key={cell}
                                        className={`flex h-16 items-center justify-center rounded-xl border-2 bg-sand/70 font-display text-3xl font-bold transition ${
                                            active
                                                ? "border-royal-bright bg-white ring-4 ring-royal-bright/15"
                                                : digits[cell]
                                                  ? "border-royal/30"
                                                  : "border-ink/10"
                                        }`}
                                    >
                                        {digits[cell] ?? ""}
                                    </span>
                                );
                            })}
                        </div>
                        <input
                            id="game-pin"
                            name="pin"
                            className="absolute inset-0 h-full w-full cursor-text bg-transparent text-transparent caret-transparent opacity-0"
                            inputMode="numeric"
                            pattern="[0-9]*"
                            autoComplete="off"
                            autoCorrect="off"
                            maxLength={GAME_PIN_LENGTH}
                            aria-describedby={hint}
                            value={digits}
                            onFocus={() => setFocused(true)}
                            onBlur={() => setFocused(false)}
                            onChange={(event) => {
                                setDigits(
                                    event.target.value.replace(/\D/g, "").slice(0, GAME_PIN_LENGTH),
                                );
                                setResult({ kind: "idle" });
                            }}
                        />
                    </div>
                    <button
                        type="submit"
                        disabled={!pin || result.kind === "checking"}
                        className={`${button("primary", "lg")} w-full`}
                    >
                        {result.kind === "checking" ? "Looking…" : "Join the quiz"}
                    </button>
                    {result.kind === "problem" && (
                        <p role="alert" className={NOTICE_BAD}>
                            {result.text}
                        </p>
                    )}
                </div>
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
