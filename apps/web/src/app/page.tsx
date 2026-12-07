import { AnswerOption, button, CARD, EYEBROW, EYEBROW_ON_STAGE, Wordmark } from "@lo-quiz/ui";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Logos } from "@/components/Logos";
import { LegalLinks } from "@/components/legal/LegalLinks";
import { joinStatus } from "@/lib/live-sessions";
import { liveStore } from "@/lib/live-store";
import { shareCard } from "@/lib/site";
import { JoinStatus } from "./join/JoinStatus";
import { PinForm } from "./PinForm";

// A page that sets `openGraph` replaces the layout's, so this one is built whole, with its address.
export const metadata: Metadata = {
    alternates: { canonical: "/" },
    ...shareCard({ path: "/" }),
};

const STEPS = [
    {
        title: "Enter the PIN",
        text: "Join the room's Wi-Fi, then type the six-digit game PIN from the TV. Or scan the QR code beside it.",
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
        <div aria-hidden="true" className="relative mx-auto w-full max-w-sm">
            <div className="relative mx-auto w-[17.5rem] rotate-[-2.5deg] rounded-[2rem] border-[6px] border-royal-deep bg-paper p-4 text-ink shadow-raised">
                <div className="mb-3 flex items-center justify-between text-xs font-medium text-mist">
                    <span>Question 4 of 12</span>
                    <span className="rounded-full bg-royal px-2.5 py-0.5 font-display text-base font-bold tabular-nums text-white">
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
                className={`${CARD} absolute -bottom-12 -right-3 w-60 rotate-[2deg] p-4 shadow-raised sm:-right-10`}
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
                            <div className="h-2 rounded-full bg-sand">
                                <div
                                    className={`h-2 rounded-full ${group.width} ${
                                        index === 0 ? "bg-gold" : "bg-iris/70"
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
        <div className="bg-wash">
            <div className="rounded-b-[2.5rem] bg-dawn text-white shadow-raised sm:rounded-b-[4rem]">
                <header className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-5 py-5">
                    <Link href="/" aria-label="Lo! Quiz home" className="flex items-center gap-3">
                        <Logos size="sm" />
                        <Wordmark className="text-2xl" />
                    </Link>
                    <nav className="flex items-center gap-1 text-sm">
                        <a
                            href="#how"
                            className={`${button("ghostOnStage", "sm")} hidden sm:inline-flex`}
                        >
                            How it works
                        </a>
                        <Link
                            href="/join"
                            className={`${button("ghostOnStage", "sm")} hidden whitespace-nowrap sm:inline-flex`}
                        >
                            Live quizzes
                        </Link>
                        <Link href="/admin" className={`${button("gold", "sm")} whitespace-nowrap`}>
                            Host sign in
                        </Link>
                    </nav>
                </header>

                <section className="mx-auto grid max-w-6xl items-center gap-14 px-5 pb-24 pt-8 md:grid-cols-2 md:pt-14 lg:gap-20">
                    <div className="space-y-8">
                        <div className="space-y-5">
                            <p className={`${EYEBROW_ON_STAGE} flex items-center gap-3`}>
                                <Logos size="md" />
                                <span>RCCG YAYA Sunday School</span>
                            </p>
                            <h1 className="font-display text-4xl font-bold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">
                                Sunday School, <span className="text-gold">together.</span>
                            </h1>
                            <p className="max-w-lg text-lg text-white/80">
                                A live quiz for the whole class. Join from your phone, answer with
                                your group, and watch the standings on the big screen.
                            </p>
                        </div>
                        <div className="max-w-md">
                            <PinForm />
                        </div>
                        {live > 0 && (
                            <p className="flex items-center gap-2 text-sm text-white/80">
                                <span
                                    aria-hidden="true"
                                    className="h-2 w-2 animate-pulse-dot rounded-full bg-gold"
                                />
                                {live === 1
                                    ? "1 quiz is live right now."
                                    : `${live} quizzes are live right now.`}{" "}
                                <Link
                                    href="/join"
                                    className="font-semibold text-white underline underline-offset-4"
                                >
                                    See {live === 1 ? "it" : "them"}
                                </Link>
                            </p>
                        )}
                    </div>
                    <div className="hidden pb-12 md:block">
                        <Preview />
                    </div>
                </section>
            </div>

            <main>
                <section id="how" className="mx-auto max-w-6xl space-y-10 px-5 py-20">
                    <div className="max-w-xl space-y-3">
                        <p className={EYEBROW}>How it works</p>
                        <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
                            Three steps from your seat to the standings
                        </h2>
                    </div>
                    <ol className="grid gap-5 md:grid-cols-3">
                        {STEPS.map((step, index) => (
                            <li key={step.title} className={`${CARD} space-y-3 p-6`}>
                                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-goldleaf font-display text-lg font-bold">
                                    {index + 1}
                                </span>
                                <h3 className="font-display text-xl font-bold">{step.title}</h3>
                                <p className="text-mist">{step.text}</p>
                            </li>
                        ))}
                    </ol>
                </section>

                <section className="border-y border-ink/10 bg-white/60">
                    <div className="mx-auto grid max-w-6xl gap-12 px-5 py-20 md:grid-cols-[1fr_1.4fr] md:items-center">
                        <div className="space-y-5">
                            <Logos size="lg" />
                            <p className={EYEBROW}>Why Lo! Quiz</p>
                            <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
                                Made for students of scripture
                            </h2>
                            <p className="text-mist">
                                Built for the RCCG Young Adults &amp; Youths Sunday School, so every
                                class can evaluate their understanding of the Word.
                            </p>
                        </div>
                        <div className="space-y-7">
                            {PROMISES.map((promise, index) => (
                                <div key={promise.title} className="flex gap-4">
                                    <span
                                        aria-hidden="true"
                                        className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl font-bold ${
                                            [
                                                "bg-ruby text-white",
                                                "bg-iris text-white",
                                                "bg-emerald text-white",
                                            ][index]
                                        }`}
                                    >
                                        {["▲", "◆", "■"][index]}
                                    </span>
                                    <div className="space-y-1">
                                        <h3 className="font-display text-lg font-bold">
                                            {promise.title}
                                        </h3>
                                        <p className="text-mist">{promise.text}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                {live > 0 && (
                    <section className="mx-auto max-w-6xl space-y-6 px-5 py-16">
                        <h2 className="font-display text-2xl font-bold">Live now</h2>
                        <div className="max-w-md">
                            <JoinStatus first={first} />
                        </div>
                    </section>
                )}
            </main>

            <footer className="bg-deep text-white">
                <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-6 px-5 py-10">
                    <div className="flex items-center gap-4">
                        <Logos size="md" />
                        <Wordmark className="text-xl" />
                    </div>
                    <p className="text-sm text-white/70">
                        A live group quiz for the RCCG YAYA Sunday School.
                    </p>
                    <Link href="/admin" className="text-sm text-white/70 hover:text-white">
                        Host sign in
                    </Link>
                </div>
                <div className="mx-auto max-w-6xl border-t border-white/10 px-5 py-5 text-white/70">
                    <LegalLinks />
                </div>
            </footer>
        </div>
    );
}
