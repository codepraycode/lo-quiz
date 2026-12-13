import { button, CARD, Wordmark } from "@lo-quiz/ui";
import type { Metadata } from "next";
import Link from "next/link";
import { Logos } from "@/components/Logos";
import { LegalLinks } from "@/components/legal/LegalLinks";

export const metadata: Metadata = { title: "Page not found" };

/** For an address that leads nowhere, and for `notFound()` in any page. */
export default function NotFound() {
    return (
        <div className="flex min-h-screen flex-col bg-wash">
            <header className="bg-dawn text-white">
                <div className="mx-auto flex max-w-md px-5 py-5">
                    <Link href="/" aria-label="Lo! Quiz home" className="flex items-center gap-3">
                        <Logos size="sm" />
                        <Wordmark className="text-xl" />
                    </Link>
                </div>
            </header>
            <main className="mx-auto w-full max-w-md flex-1 px-5 py-10">
                <div className={`${CARD} space-y-4 p-6 text-center`}>
                    <h1 className="font-display text-3xl font-bold">Page not found</h1>
                    <p className="text-mist">
                        The address may be mistyped, or what was there has been removed.
                    </p>
                    <Link href="/join" className={`${button("primary", "lg")} w-full`}>
                        Join a quiz
                    </Link>
                    <Link href="/" className={`${button("soft")} w-full`}>
                        Go to the home page
                    </Link>
                </div>
            </main>
            <footer className="mx-auto w-full max-w-md px-5 pb-8 text-mist">
                <LegalLinks />
            </footer>
        </div>
    );
}
