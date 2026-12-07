"use client";

import { HEARTBEAT, type JoinStatus as Status, joinStatusSchema } from "@lo-quiz/shared";
import { useEffect, useState } from "react";

const BUTTON = "block rounded-lg px-5 py-4 text-center text-lg font-bold";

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
        <div className="space-y-6" aria-live="polite">
            {quizzes.length === 0 && (
                <p>
                    {status ? "No quiz is live right now." : "Checking for a live quiz…"} This page
                    checks again by itself.
                </p>
            )}
            {quizzes.map((quiz) => (
                <section
                    key={`${quiz.localUrl} ${quiz.title}`}
                    className="space-y-3 rounded-lg border border-white/15 p-4"
                >
                    <h2 className="break-words font-display text-2xl font-bold">{quiz.title}</h2>
                    <p>
                        {quiz.wifiName ? (
                            <>
                                Connect to the Wi-Fi{" "}
                                <strong className="break-all">{quiz.wifiName}</strong> first, then
                                tap Join.
                            </>
                        ) : (
                            "Connect to the Wi-Fi in the room first, then tap Join."
                        )}
                    </p>
                    <a href={quiz.localUrl} className={`${BUTTON} bg-gold text-night`}>
                        Join
                    </a>
                    {quiz.onlineUrl && (
                        <>
                            <a href={quiz.onlineUrl} className={`${BUTTON} bg-white/15`}>
                                Join online
                            </a>
                            <p className="text-sm opacity-70">
                                Join online uses your own data. If a warning page appears, tap
                                “Visit Site”.
                            </p>
                        </>
                    )}
                </section>
            ))}
            {offline && (
                <p role="status" className="text-coral">
                    Can't reach the internet. Check your connection.
                </p>
            )}
        </div>
    );
}
