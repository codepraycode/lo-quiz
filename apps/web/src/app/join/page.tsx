import { Wordmark } from "@lo-quiz/ui";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Logos } from "@/components/Logos";
import { LegalLinks } from "@/components/legal/LegalLinks";
import { joinStatus } from "@/lib/live-sessions";
import { liveStore } from "@/lib/live-store";
import { shareCard } from "@/lib/site";
import { JoinStatus } from "./JoinStatus";

const description = "See which Lo! Quiz is live in your room and join it from your phone.";

export const metadata: Metadata = {
    title: "Join a quiz",
    description,
    ...shareCard({ path: "/join", title: "Join a quiz · Lo! Quiz", description }),
};

export default async function JoinPage() {
    // Asked afresh each time, never built ahead.
    await connection();
    const first = await joinStatus(liveStore).catch((error) => {
        console.error("The join page couldn't load what is live:", error);
        return null;
    });

    return (
        <div className="min-h-screen bg-wash">
            <div className="bg-dawn text-white">
                <header className="mx-auto flex max-w-md items-center justify-between px-5 py-5">
                    <Link href="/" aria-label="Lo! Quiz home" className="flex items-center gap-3">
                        <Logos size="sm" />
                        <Wordmark className="text-xl" />
                    </Link>
                    <Link href="/" className="text-sm text-white/80 hover:text-white">
                        Have a game PIN?
                    </Link>
                </header>
                <div className="mx-auto max-w-md space-y-2 px-5 pb-10 pt-4">
                    <h1 className="font-display text-3xl font-bold">Join a quiz</h1>
                    <p className="text-white/80">
                        Quizzes that are on right now. Connect to the room's Wi-Fi, then tap Join.
                    </p>
                </div>
            </div>
            <main className="mx-auto max-w-md space-y-8 px-5 py-8">
                <JoinStatus first={first} />
            </main>
            <footer className="mx-auto max-w-md px-5 pb-8 text-mist">
                <LegalLinks />
            </footer>
        </div>
    );
}
