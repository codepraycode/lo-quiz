import { button, CARD, Icon } from "@lo-quiz/ui";
import Link from "next/link";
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
