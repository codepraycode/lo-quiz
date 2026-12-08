import { button, CARD, EYEBROW_ON_STAGE, Icon, Wordmark } from "@lo-quiz/ui";
import Link from "next/link";
import { Logos } from "@/components/Logos";
import { LegalLinks } from "@/components/legal/LegalLinks";
import { BackButton } from "./BackButton";

/** The big "404", drawn in the page's colours so it reads as part of the design. */
function Code() {
    return (
        <p
            aria-hidden="true"
            className="bg-gradient-to-b from-royal-bright to-iris bg-clip-text font-display text-8xl font-extrabold leading-none tracking-tight text-transparent sm:text-9xl"
        >
            404
        </p>
    );
}

/** Page not found, for the public site: a header, plain words, and the ways back. */
export function SiteNotFound() {
    return (
        <div className="flex min-h-screen flex-col bg-wash">
            <header className="rounded-b-[2rem] bg-dawn text-white shadow-raised">
                <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-5 py-5">
                    <Link href="/" aria-label="Lo! Quiz home" className="flex items-center gap-3">
                        <Logos size="sm" />
                        <Wordmark className="text-2xl" />
                    </Link>
                    <p className={EYEBROW_ON_STAGE}>Page not found</p>
                </div>
            </header>

            <main className="mx-auto w-full max-w-2xl flex-1 space-y-8 px-5 py-12 text-center">
                <div className="space-y-4">
                    <Code />
                    <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
                        We can't find that page
                    </h1>
                    <p className="text-lg text-mist">
                        The address may have a typo, or the page may have moved or been removed.
                    </p>
                </div>

                <div className="flex flex-wrap justify-center gap-3">
                    <Link href="/" className={button("primary", "lg")}>
                        Go to the home page
                    </Link>
                    <Link href="/join" className={button("soft", "lg")}>
                        Join a live quiz
                    </Link>
                </div>

                <section className={`${CARD} space-y-3 p-5 text-left`}>
                    <h2 className="font-display text-lg font-bold">Looking for something?</h2>
                    <ul className="space-y-2">
                        <li>
                            <Link href="/join" className="font-semibold text-royal underline">
                                Join a quiz
                            </Link>
                            <span className="text-mist"> with the game PIN on the TV.</span>
                        </li>
                        <li>
                            <Link href="/admin" className="font-semibold text-royal underline">
                                Host sign in
                            </Link>
                            <span className="text-mist"> to manage exercises and results.</span>
                        </li>
                        <li className="text-mist">
                            A link to send questions that stopped working? An admin may have
                            replaced it. Ask them for the new one.
                        </li>
                    </ul>
                </section>
            </main>

            <footer className="mx-auto w-full max-w-6xl px-5 pb-8 text-mist">
                <LegalLinks />
            </footer>
        </div>
    );
}

/**
 * Page not found, inside the admin pages: the header and tabs stay, so the way on is one tap.
 * Typically an exercise that was deleted, or an old address.
 */
export function AdminNotFound() {
    return (
        <section className={`${CARD} mx-auto my-4 max-w-xl space-y-6 p-6 text-center sm:p-10`}>
            <div className="space-y-3">
                <Code />
                <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
                    That page isn't here
                </h1>
                <p className="text-mist">
                    The exercise or page may have been deleted, or the address is wrong. Use the
                    tabs above, or one of these.
                </p>
            </div>
            <div className="flex flex-wrap justify-center gap-3">
                <Link href="/admin" className={button("primary")}>
                    All exercises
                </Link>
                <BackButton fallback="/admin" className={button("soft")}>
                    <Icon name="arrowLeft" />
                    Go back
                </BackButton>
            </div>
        </section>
    );
}
