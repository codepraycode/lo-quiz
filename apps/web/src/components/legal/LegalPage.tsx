import { CARD, Collapsible, EYEBROW_ON_STAGE, Wordmark } from "@lo-quiz/ui";
import Link from "next/link";
import type { ReactNode } from "react";
import { Logos } from "@/components/Logos";
import { LEGAL_UPDATED } from "@/lib/legal";
import { LegalLinks } from "./LegalLinks";

export type LegalSection = { id: string; title: string; body: ReactNode };

type Props = {
    eyebrow: string;
    title: string;
    /** One or two lines under the title: what the page is for. */
    summary: string;
    sections: LegalSection[];
    /** Shows when the legal wording last changed. Off for pages that aren't legal ones. */
    dated?: boolean;
};

/**
 * The frame every legal page (and the host guide) shares: the header, a list of what is on the page (a panel that
 * opens on a phone, and stays beside the text on a laptop), the sections, and the foot links.
 */
export function LegalPage({ eyebrow, title, summary, sections, dated = true }: Props) {
    return (
        <div className="min-h-screen bg-wash">
            <header className="rounded-b-[2rem] bg-dawn text-white shadow-raised">
                <div className="mx-auto max-w-6xl px-5 pb-10 pt-5">
                    <Link href="/" aria-label="Lo! Quiz home" className="flex items-center gap-3">
                        <Logos size="sm" />
                        <Wordmark className="text-2xl" />
                    </Link>
                    <div className="mt-8 max-w-3xl space-y-3">
                        <p className={EYEBROW_ON_STAGE}>{eyebrow}</p>
                        <h1 className="font-display text-4xl font-bold leading-tight tracking-tight sm:text-5xl">
                            {title}
                        </h1>
                        <p className="text-lg text-white/80">{summary}</p>
                        {dated && (
                            <p className="text-sm text-white/70">
                                Last updated{" "}
                                <time dateTime={LEGAL_UPDATED.iso}>{LEGAL_UPDATED.text}</time>
                            </p>
                        )}
                    </div>
                </div>
            </header>

            <main className="mx-auto grid max-w-6xl items-start gap-6 px-4 py-8 sm:px-5 grid-cols-[minmax(0,1fr)] lg:grid-cols-[16rem_minmax(0,1fr)]">
                <aside className="lg:sticky lg:top-6">
                    <Collapsible title="On this page">
                        <nav aria-label="On this page">
                            <ol className="space-y-2 text-sm">
                                {sections.map((section) => (
                                    <li key={section.id}>
                                        <a
                                            href={`#${section.id}`}
                                            className="text-ink/80 underline-offset-4 hover:text-royal hover:underline"
                                        >
                                            {section.title}
                                        </a>
                                    </li>
                                ))}
                            </ol>
                        </nav>
                    </Collapsible>
                </aside>
                <article className={`${CARD} space-y-10 p-5 sm:p-9`}>
                    {sections.map((section) => (
                        <section key={section.id} id={section.id} className="scroll-mt-6 space-y-4">
                            <h2 className="font-display text-2xl font-bold tracking-tight">
                                {section.title}
                            </h2>
                            {section.body}
                        </section>
                    ))}
                </article>
            </main>

            <footer className="mx-auto max-w-6xl px-5 pb-10 text-mist">
                <LegalLinks />
            </footer>
        </div>
    );
}
