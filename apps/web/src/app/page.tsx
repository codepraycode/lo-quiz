import { answerOptions } from "@lo-quiz/shared";
import { AnswerOption, button, CARD, EYEBROW, Wordmark } from "@lo-quiz/ui";
import Link from "next/link";
import { connection } from "next/server";
import { joinStatus } from "@/lib/live-sessions";
import { liveStore } from "@/lib/live-store";
import { JoinStatus } from "./join/JoinStatus";
import { PinForm } from "./PinForm";

const STEPS = [
    {
        title: "Enter the PIN",
        text: "Join the room's Wi-Fi, then type the six-digit game PIN from the TV. Or scan the QR code.",
    },
    {
        title: "Play with your group",
        text: "Pick a group, then tap your answer before the clock runs out. One tap, and it's final.",
    },
    {
        title: "Watch the standings",
        text: "Everyone's answers add up to one group score. The TV shows how your group is doing.",
    },
] as const;

const PROMISES = [
    {
        title: "Groups, not individuals",
        text: "The big screen shows group scores only. Nobody is singled out in front of the room.",
    },
    {
        title: "Built for the room",
        text: "The game runs on one laptop and the room's Wi-Fi, so a poor internet connection never stops a quiz.",
    },
    {
        title: "Right on any phone",
        text: "No app to install and no account to make. Your name and number are all it takes.",
    },
] as const;

/** A picture of the game, made of the real pieces: what a phone and the TV look like. */
function Preview() {
    const groups = [
        { name: "Faith", score: "7.50", width: "w-full" },
        { name: "Hope", score: "6.25", width: "w-[84%]" },
        { name: "Love", score: "5.00", width: "w-[68%]" },
    ];
    return (
        <div aria-hidden="true" className="relative mx-auto w-full max-w-md">
            <div className="absolute -inset-6 rounded-[3rem] bg-gold/10 blur-3xl" />
            <div
                className={`${CARD} relative mx-auto w-[17rem] rotate-[-2deg] bg-raised p-4 shadow-raised`}
            >
                <div className="mb-3 flex items-baseline justify-between text-xs text-mist">
                    <span>Question 4 of 12</span>
                    <span className="font-display text-2xl font-bold tabular-nums text-gold">
                        12
                    </span>
                </div>
                <p className="mb-3 font-display text-lg font-bold leading-snug">
                    Who led Israel across the Jordan?
                </p>
                <div className="space-y-2">
                    {["Moses", "Joshua", "Caleb", "Aaron"].map((text, index) => (
                        <AnswerOption
                            key={text}
                            index={index}
                            text={text}
                            mark={index === 1 ? "chosen" : index === 3 ? "dimmed" : undefined}
                        />
                    ))}
                </div>
            </div>
            <div
                className={`${CARD} absolute -bottom-14 -right-2 w-60 rotate-[2deg] bg-lift p-4 shadow-raised sm:-right-8`}
            >
                <p className={`${EYEBROW} mb-3`}>Standings</p>
                <ul className="space-y-2.5">
                    {groups.map((group, index) => (
                        <li key={group.name} className="space-y-1">
                            <div className="flex justify-between text-sm font-semibold">
                                <span>
                                    {index + 1}. {group.name}
                                </span>
                                <span className="tabular-nums">{group.score}</span>
                            </div>
                            <div className="h-2 rounded-full bg-white/10">
                                <div
                                    className={`h-2 rounded-full ${group.width} ${
                                        index === 0 ? "bg-gold" : "bg-violet/80"
                                    }`}
                                />
                            </div>
                        </li>
                    ))}
                </ul>
            </div>
        </div>
    );
}

export default async function HomePage() {
    // What is live is asked afresh for every visitor, never built ahead.
    await connection();
    const first = await joinStatus(liveStore).catch((error) => {
        console.error("The home page couldn't load what is live:", error);
        return null;
    });
    const live = first?.quizzes.length ?? 0;

    return (
        <div className="bg-aurora bg-fixed">
            <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
                <Link href="/" aria-label="Lo! Quiz home">
                    <Wordmark className="text-2xl" />
                </Link>
                <nav className="flex items-center gap-1 text-sm">
                    <a href="#how" className={`${button("ghost", "sm")} hidden sm:inline-flex`}>
                        How it works
                    </a>
                    <Link href="/join" className={button("ghost", "sm")}>
                        Live quizzes
                    </Link>
                    <Link href="/admin" className={button("soft", "sm")}>
                        Host sign in
                    </Link>
                </nav>
            </header>

            <main>
                <section className="mx-auto grid max-w-6xl items-center gap-12 px-5 pb-20 pt-8 md:grid-cols-[1fr_1fr] md:pt-16 lg:gap-20">
                    <div className="space-y-8">
                        <div className="space-y-5">
                            <p className={EYEBROW}>RCCG YAYA Sunday School</p>
                            <h1 className="font-display text-4xl font-bold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">
                                The Sunday School quiz your whole group plays{" "}
                                <span className="text-gold">together.</span>
                            </h1>
                            <p className="max-w-lg text-lg text-mist">
                                Join from your phone, watch the questions on the big screen, and see
                                your group climb the standings.
                            </p>
                        </div>
                        <div className="max-w-md">
                            <PinForm />
                        </div>
                        {live > 0 && (
                            <p className="flex items-center gap-2 text-sm text-mist">
                                <span
                                    aria-hidden="true"
                                    className="h-2 w-2 animate-pulse-dot rounded-full bg-mint"
                                />
                                {live === 1
                                    ? "1 quiz is live right now."
                                    : `${live} quizzes are live right now.`}{" "}
                                <Link
                                    href="/join"
                                    className="text-white underline underline-offset-4"
                                >
                                    See {live === 1 ? "it" : "them"}
                                </Link>
                            </p>
                        )}
                    </div>
                    <div className="hidden pb-8 md:block">
                        <Preview />
                    </div>
                </section>

                <section id="how" className="border-y border-white/[0.06] bg-surface/60">
                    <div className="mx-auto max-w-6xl space-y-10 px-5 py-16">
                        <div className="max-w-xl space-y-3">
                            <p className={EYEBROW}>How it works</p>
                            <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
                                Three steps from your seat to the standings
                            </h2>
                        </div>
                        <ol className="grid gap-5 md:grid-cols-3">
                            {STEPS.map((step, index) => (
                                <li key={step.title} className={`${CARD} space-y-3 p-6`}>
                                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gold/15 font-display font-bold text-gold">
                                        {index + 1}
                                    </span>
                                    <h3 className="font-display text-xl font-bold">{step.title}</h3>
                                    <p className="text-mist">{step.text}</p>
                                </li>
                            ))}
                        </ol>
                    </div>
                </section>

                <section className="mx-auto max-w-6xl space-y-10 px-5 py-16">
                    <div className="max-w-xl space-y-3">
                        <p className={EYEBROW}>Why Lo! Quiz</p>
                        <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
                            Made for a room full of friends
                        </h2>
                    </div>
                    <div className="grid gap-x-10 gap-y-8 md:grid-cols-3">
                        {PROMISES.map((promise, index) => (
                            <div key={promise.title} className="flex gap-4">
                                <span
                                    aria-hidden="true"
                                    className={`mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-night ${
                                        ["bg-coral", "bg-sky", "bg-mint"][index]
                                    }`}
                                >
                                    {answerOptions[index]?.shape}
                                </span>
                                <div className="space-y-1.5">
                                    <h3 className="font-display text-lg font-bold">
                                        {promise.title}
                                    </h3>
                                    <p className="text-mist">{promise.text}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </section>

                {live > 0 && (
                    <section className="mx-auto max-w-6xl space-y-6 px-5 pb-16">
                        <h2 className="font-display text-2xl font-bold">Live now</h2>
                        <div className="max-w-md">
                            <JoinStatus first={first} />
                        </div>
                    </section>
                )}
            </main>

            <footer className="border-t border-white/[0.06]">
                <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-8 text-sm text-mist">
                    <Wordmark className="text-lg text-white" />
                    <p>A live group quiz for the RCCG YAYA Sunday School.</p>
                    <Link href="/admin" className="hover:text-white">
                        Host sign in
                    </Link>
                </div>
            </footer>
        </div>
    );
}
