import type { Metadata } from "next";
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
        <main className="mx-auto max-w-md space-y-6 p-4">
            <h1 className="font-display text-3xl font-bold">
                Lo<span className="text-gold">!</span> Quiz
            </h1>
            <JoinStatus first={first} />
        </main>
    );
}
