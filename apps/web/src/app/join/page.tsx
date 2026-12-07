import { Wordmark } from "@lo-quiz/ui";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { joinStatus } from "@/lib/live-sessions";
import { liveStore } from "@/lib/live-store";
import { JoinStatus } from "./JoinStatus";

export const metadata: Metadata = { title: "Join · Lo! Quiz" };

export default async function JoinPage() {
    // Asked afresh each time, never built ahead.
    await connection();
    const first = await joinStatus(liveStore).catch((error) => {
        console.error("The join page couldn't load what is live:", error);
        return null;
    });

    return (
        <div className="min-h-screen bg-aurora bg-fixed">
            <main className="mx-auto max-w-md space-y-8 px-5 py-8">
                <header className="flex items-center justify-between">
                    <Link href="/" aria-label="Lo! Quiz home">
                        <Wordmark className="text-2xl" />
                    </Link>
                    <Link href="/" className="text-sm text-mist hover:text-white">
                        Have a game PIN?
                    </Link>
                </header>
                <div className="space-y-2">
                    <h1 className="font-display text-3xl font-bold">Join a quiz</h1>
                    <p className="text-mist">
                        Quizzes that are on right now. Connect to the room's Wi-Fi, then tap Join.
                    </p>
                </div>
                <JoinStatus first={first} />
            </main>
        </div>
    );
}
