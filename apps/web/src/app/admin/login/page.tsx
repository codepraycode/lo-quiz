import { CARD, EYEBROW, Wordmark } from "@lo-quiz/ui";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/admin";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Sign in · Lo! Quiz" };

export default async function LoginPage() {
    if (await getAdmin()) redirect("/admin");

    return (
        <main className="flex min-h-screen flex-col items-center justify-center gap-8 bg-aurora bg-fixed p-4">
            <div className="space-y-2 text-center">
                <Link href="/" aria-label="Lo! Quiz home">
                    <Wordmark className="text-4xl" />
                </Link>
                <p className={EYEBROW}>Admin</p>
            </div>
            <div className={`${CARD} w-full max-w-sm p-6`}>
                <LoginForm />
            </div>
            <Link href="/" className="text-sm text-mist hover:text-white">
                ← Back to the home page
            </Link>
        </main>
    );
}
