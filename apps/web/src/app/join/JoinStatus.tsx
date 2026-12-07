"use client";

import { HEARTBEAT, joinStatusSchema, type JoinStatus as Status } from "@lo-quiz/shared";
import { NOTICE_BAD } from "@lo-quiz/ui";
import { useEffect, useState } from "react";
import { QuizCard } from "./QuizCard";

/** Shows what is live, and asks again every few seconds. */
export function JoinStatus({ first }: { first: Status | null }) {
    const [status, setStatus] = useState(first);
    const [offline, setOffline] = useState(false);

    useEffect(() => {
        let stopped = false;
        let timer: ReturnType<typeof setTimeout>;

        async function ask() {
            // A page in a pocket doesn't need to know.
            if (!document.hidden) {
                try {
                    const response = await fetch("/api/join/status");
                    const next = joinStatusSchema.parse(await response.json());
                    if (!stopped) {
                        setStatus(next);
                        setOffline(false);
                    }
                } catch {
                    // What was last known stays on screen.
                    if (!stopped) setOffline(true);
                }
            }
            if (!stopped) timer = setTimeout(ask, HEARTBEAT.everyMs);
        }
        timer = setTimeout(ask, HEARTBEAT.everyMs);

        return () => {
            stopped = true;
            clearTimeout(timer);
        };
    }, []);

    const quizzes = status?.quizzes ?? [];

    return (
        <div className="space-y-4" aria-live="polite">
            {quizzes.length === 0 && (
                <p className="rounded-2xl border border-dashed border-white/15 p-5 text-mist">
                    {status ? "No quiz is live right now." : "Checking for a live quiz…"} This page
                    checks again by itself.
                </p>
            )}
            {quizzes.map((quiz) => (
                <QuizCard key={`${quiz.localUrl} ${quiz.title}`} quiz={quiz} />
            ))}
            {offline && (
                <p role="status" className={NOTICE_BAD}>
                    Can't reach the internet. Check your connection.
                </p>
            )}
        </div>
    );
}
