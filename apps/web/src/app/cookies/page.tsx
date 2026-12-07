import type { Metadata } from "next";
import { LegalPage, type LegalSection } from "@/components/legal/LegalPage";
import { A, Note, P, Table, Ul } from "@/components/legal/prose";
import { shareCard } from "@/lib/site";

const description =
    "The few small things Lo! Quiz keeps in your browser, what each is for, and how to clear them.";

export const metadata: Metadata = {
    title: "Cookies and browser storage",
    description,
    alternates: { canonical: "/cookies" },
    ...shareCard({
        path: "/cookies",
        title: "Cookies and browser storage · Lo! Quiz",
        description,
    }),
};

const SECTIONS: LegalSection[] = [
    {
        id: "in-short",
        title: "The short version",
        body: (
            <>
                <Ul>
                    <li>No advertising cookies, no tracking cookies and no analytics.</li>
                    <li>
                        No fonts, scripts or pictures are loaded from other companies' servers. The
                        one exception is a human check on teachers' question links, and only if it
                        has been switched on because of spam.
                    </li>
                    <li>
                        What is kept is only what a feature you asked for needs, so we do not show a
                        cookie banner. If that ever changes, we will ask you first.
                    </li>
                </Ul>
            </>
        ),
    },
    {
        id: "list",
        title: "What is kept, and why",
        body: (
            <>
                <Table
                    head={["Name", "Where", "What it is for", "How long"]}
                    rows={[
                        {
                            key: "auth",
                            cells: [
                                "Sign-in cookies (their names begin with sb-)",
                                "Admins' browsers: a cookie",
                                "Keeps you signed in to the admin dashboard.",
                                "Until you sign out or the sign-in expires.",
                            ],
                        },
                        {
                            key: "token",
                            cells: [
                                "loquiz.sessionToken",
                                "A student's phone: browser storage",
                                "Proves it is you in this game, so a reload does not log you out. It holds no name or number.",
                                "Until you clear your browser's data.",
                            ],
                        },
                        {
                            key: "teacher",
                            cells: [
                                "lo-quiz:teacher, lo-quiz:sent and lo-quiz:draft",
                                "A teacher's browser: browser storage",
                                "Remembers your name and number, the keys to questions you sent (so you can edit them), and a question you are still writing.",
                                "Until you clear your browser's data.",
                            ],
                        },
                        {
                            key: "host-pin",
                            cells: [
                                "loquiz.hostPin",
                                "The host's browser tab: session storage",
                                "Keeps the host signed in to the dashboard while the tab is open.",
                                "Until the tab is closed.",
                            ],
                        },
                        {
                            key: "turnstile",
                            cells: [
                                "Cloudflare Turnstile",
                                "Teachers' question links, only if switched on",
                                "Checks that a visitor is a person, not a robot.",
                                "Set by Cloudflare. See their policy.",
                            ],
                        },
                    ]}
                />
                <P>
                    Storage is only a convenience. If your browser blocks it, Lo! Quiz still works.
                    Students can rejoin with their number, and teachers can type their details
                    again.
                </P>
            </>
        ),
    },
    {
        id: "clear",
        title: "How to clear it",
        body: (
            <>
                <P>
                    In your browser's settings, look for "Clear browsing data" (or "Delete cookies
                    and site data"), and choose this site. On a shared phone or computer, do it
                    after you are finished.
                </P>
                <Note>
                    <P>
                        On a shared computer, always <strong>sign out</strong> of the admin
                        dashboard when you are done.
                    </P>
                </Note>
            </>
        ),
    },
    {
        id: "more",
        title: "More",
        body: (
            <P>
                How we handle personal details is in the <A href="/privacy">privacy policy</A>. The
                rules for using Lo! Quiz are in the <A href="/terms">terms of use</A>.
            </P>
        ),
    },
];

export default function CookiesPage() {
    return (
        <LegalPage
            eyebrow="Cookies"
            title="Cookies and browser storage"
            summary="The few small things Lo! Quiz keeps in your browser, and what each is for."
            sections={SECTIONS}
        />
    );
}
