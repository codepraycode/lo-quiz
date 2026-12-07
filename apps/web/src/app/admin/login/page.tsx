import { CARD, EYEBROW_ON_STAGE, Wordmark } from "@lo-quiz/ui";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Logos } from "@/components/Logos";
import { LegalLinks } from "@/components/legal/LegalLinks";
import { getAdmin } from "@/lib/admin";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage() {
    if (await getAdmin()) redirect("/admin");

    return (
        <main className="flex min-h-screen flex-col items-center justify-center gap-8 bg-dawn p-4 text-white">
            <div className="flex flex-col items-center gap-4 text-center">
                <Logos size="lg" />
                <Link href="/" aria-label="Lo! Quiz home">
                    <Wordmark className="text-4xl" />
                </Link>
                <p className={EYEBROW_ON_STAGE}>Admin</p>
            </div>
            <div className={`${CARD} w-full max-w-sm p-6 text-ink shadow-raised`}>
                <LoginForm />
            </div>
            <Link href="/" className="text-sm text-white/80 hover:text-white">
                ← Back to the home page
            </Link>
            <LegalLinks className="text-white/70" />
        </main>
    );
}
