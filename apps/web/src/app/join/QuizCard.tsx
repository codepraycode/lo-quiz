import { button, CARD } from "@lo-quiz/ui";

export type Quiz = {
    title: string;
    wifiName: string;
    localUrl: string;
    onlineUrl?: string;
};

function WifiIcon() {
    return (
        <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="mt-0.5 h-5 w-5 shrink-0 text-royal"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
        >
            <path d="M2 8.8a15 15 0 0 1 20 0" />
            <path d="M5 12.5a10 10 0 0 1 14 0" />
            <path d="M8.5 16.2a5 5 0 0 1 7 0" />
            <path d="M12 20h.01" />
        </svg>
    );
}

/** One live quiz, with the way in. The same card on the home page and on `/join`. */
export function QuizCard({ quiz }: { quiz: Quiz }) {
    return (
        <section className={`${CARD} space-y-4 border-t-4 border-t-gold p-5`}>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-leafink">
                <span
                    aria-hidden="true"
                    className="h-2 w-2 animate-pulse-dot rounded-full bg-leaf"
                />
                Live now
            </div>
            <h2 className="break-words font-display text-2xl font-bold leading-tight">
                {quiz.title}
            </h2>
            <p className="flex gap-3 rounded-xl bg-sand p-3 text-sm text-mist">
                <WifiIcon />
                <span>
                    {quiz.wifiName ? (
                        <>
                            Connect to the Wi-Fi{" "}
                            <strong className="break-all font-semibold text-ink">
                                {quiz.wifiName}
                            </strong>{" "}
                            first, then tap Join.
                        </>
                    ) : (
                        "Connect to the Wi-Fi in the room first, then tap Join."
                    )}
                </span>
            </p>
            <a href={quiz.localUrl} className={`${button("primary", "lg")} w-full`}>
                Join the quiz
            </a>
            {quiz.onlineUrl && (
                <>
                    <a href={quiz.onlineUrl} className={`${button("soft")} w-full`}>
                        Join online
                    </a>
                    <p className="text-xs text-mist">
                        Not in the room? Use this. Joining online uses your own data. If a warning
                        page appears, tap “Visit Site”.
                    </p>
                </>
            )}
        </section>
    );
}
