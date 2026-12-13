import type { Metadata } from "next";
import { LegalPage, type LegalSection } from "@/components/legal/LegalPage";
import { A, H3, Note, P, Table, Ul } from "@/components/legal/prose";
import { CONTACT_URL, REGULATOR } from "@/lib/legal";
import { shareCard } from "@/lib/site";

const description =
    "How Lo! Quiz handles names, phone numbers and answers: what we collect, why, who can see it, how long we keep it, and your rights.";

export const metadata: Metadata = {
    title: "Privacy policy",
    description,
    alternates: { canonical: "/privacy" },
    ...shareCard({ path: "/privacy", title: "Privacy policy · Lo! Quiz", description }),
};

const SECTIONS: LegalSection[] = [
    {
        id: "in-short",
        title: "The short version",
        body: (
            <Ul>
                <li>
                    We ask students for a <strong>full name</strong> and a{" "}
                    <strong>Nigerian phone number</strong>. Nothing else.
                </li>
                <li>
                    The TV and the host's screen show <strong>group scores only</strong>, never one
                    student's score or answers.
                </li>
                <li>
                    After a game, the answers are saved in a results record that only the church's{" "}
                    <strong>signed-in admins</strong> can see.
                </li>
                <li>
                    We use <strong>no ads, no analytics and no tracking</strong>. We never sell your
                    details or use them for marketing.
                </li>
                <li>Each game starts empty. We do not build a profile of you across games.</li>
                <li>
                    Lo! Quiz is for people aged <strong>18 and over</strong>. You tick a box to say
                    so before you join a quiz or send a question. Read{" "}
                    <A href="/privacy/students">the plain-words page for students and parents</A>.
                </li>
                <li>
                    You can ask to see, correct or delete your details. See{" "}
                    <A href="#your-rights">Your rights</A>.
                </li>
            </Ul>
        ),
    },
    {
        id: "who",
        title: "Who is responsible",
        body: (
            <>
                <P>
                    Lo! Quiz is a live group quiz for the RCCG YAYA Sunday School. It is open-source
                    software, made by volunteers (the Lo! Quiz team, written here as "we").
                </P>
                <P>
                    <strong>
                        The church that runs a quiz is responsible for its students' details.
                    </strong>{" "}
                    It decides who joins and what the results are used for. We provide the software
                    and run the cloud service (the web pages, the database and the sign-in) on the
                    church's behalf, and we handle students' details only to provide that service.
                </P>
                <P>
                    For the website itself, meaning admin accounts, teachers who send in questions
                    and people who visit the pages, we are responsible.
                </P>
                <P>
                    We handle personal data in line with the Nigeria Data Protection Act 2023. To
                    reach us, see <A href="#contact">Contact</A>.
                </P>
            </>
        ),
    },
    {
        id: "covers",
        title: "What this policy covers",
        body: (
            <>
                <P>This policy covers every part of Lo! Quiz:</P>
                <Ul>
                    <li>
                        the website (the home page, joining a quiz, sending in a question, and the
                        admin dashboard);
                    </li>
                    <li>the student screen that opens on a phone during a game;</li>
                    <li>the TV screen and the host's screen;</li>
                    <li>the Lo! Quiz program that runs the game on the host's laptop.</li>
                </Ul>
                <P>
                    It does not cover other websites that we link to. They have their own policies.
                </P>
            </>
        ),
    },
    {
        id: "what-we-handle",
        title: "What we handle, and why",
        body: (
            <>
                <Table
                    head={["Who", "What", "Why", "Where it lives"]}
                    rows={[
                        {
                            key: "students",
                            cells: [
                                "Students",
                                "Your full name and Nigerian phone number; the group you are in; each answer you give, when it arrived, and whether it was right.",
                                "To put you in a group, work out your group's score, and let class leaders see how the class did.",
                                "On the host's laptop during the game. Afterwards, in the cloud, as a results record.",
                            ],
                        },
                        {
                            key: "teachers",
                            cells: [
                                "Teachers who send in questions",
                                "Your full name and phone number; the questions, Bible references and any picture you send.",
                                "So admins know who wrote a question and can ask about it.",
                                "In the cloud. Your own browser also remembers them (see Cookies and storage).",
                            ],
                        },
                        {
                            key: "admins",
                            cells: [
                                "Admins",
                                "Your name, email address and password (kept scrambled, so nobody can read it), and a sign-in cookie.",
                                "To let church leaders prepare quizzes and see results.",
                                "In the cloud.",
                            ],
                        },
                        {
                            key: "laptops",
                            cells: [
                                "Host laptops",
                                "The computer's name, operating system, processor, memory, free disk space and program version, plus an ID made from the computer by a one-way scramble. The computer's real ID never leaves the laptop.",
                                "To activate a laptop, tell laptops apart, and switch one off if it is lost.",
                                "In the cloud.",
                            ],
                        },
                        {
                            key: "visitors",
                            cells: [
                                "Anyone using the website",
                                "What every web server sees: your IP address, browser type and the time. Counts of recent attempts to send questions or upload results.",
                                "To show you the pages and to keep the service safe from abuse.",
                                "In our hosting providers' logs. The counts are kept in the cloud for one day.",
                            ],
                        },
                    ]}
                />
                <H3>What we do not collect</H3>
                <P>
                    We do not ask students for an email address, home address, date of birth, photo,
                    location or contacts. We take no payments. We do not send text messages or call
                    phone numbers: a number is only used to tell students apart within one game, and
                    to let you back in if your phone reloads.
                </P>
                <Note>
                    <P>
                        Because this is a church quiz, even a name on a class list says something
                        about a person's faith. That is why we handle it with extra care and use it
                        for nothing but the quiz.
                    </P>
                </Note>
            </>
        ),
    },
    {
        id: "use",
        title: "How we use it, and our reasons",
        body: (
            <>
                <P>We use your details to:</P>
                <Ul>
                    <li>
                        run the game you chose to join, and show the right results to the right
                        people;
                    </li>
                    <li>make the results, reports and transcripts that church admins use;</li>
                    <li>keep the service secure, and find and fix faults.</li>
                </Ul>
                <P>
                    Our reasons are that you choose to join, confirm you are 18 or older, tick the
                    agreement and give your details (your consent); and the church's and our
                    legitimate interest in running a Sunday School activity and keeping the service
                    secure.
                </P>
                <P>
                    <strong>We never</strong> sell your details, show ads, build profiles, send
                    marketing, or use your details for anything other than the quiz.
                </P>
                <P>
                    You can take back your consent at any time: ask the host to remove you from the
                    game, or ask for your results to be deleted (see{" "}
                    <A href="#your-rights">Your rights</A>). That does not undo what already
                    happened.
                </P>
            </>
        ),
    },
    {
        id: "who-sees",
        title: "Who can see what",
        body: (
            <Table
                head={["Person", "What they can see"]}
                rows={[
                    {
                        key: "you",
                        cells: [
                            "You (a student)",
                            "Whether your own answer was right, and your group's place.",
                        ],
                    },
                    {
                        key: "others",
                        cells: [
                            "Other students",
                            "Group names, group scores and group places. Never another person's details.",
                        ],
                    },
                    {
                        key: "tv",
                        cells: [
                            "The TV",
                            "Group names, scores and places. Never a person's name, score or answer.",
                        ],
                    },
                    {
                        key: "host",
                        cells: [
                            "The host (who runs the game)",
                            "The names and the last four digits of the phone numbers of those who joined, and their groups, so they can move or remove someone. Not anyone's answers or scores.",
                        ],
                    },
                    {
                        key: "admins",
                        cells: [
                            "Church admins (signed in)",
                            "The full results: names, phone numbers and each answer, in reports and transcripts. Also the details teachers give.",
                        ],
                    },
                    {
                        key: "team",
                        cells: [
                            "The Lo! Quiz team",
                            "We can reach the cloud database to run and repair the service. We do so only when needed.",
                        ],
                    },
                    {
                        key: "others-law",
                        cells: ["Anyone else", "Nobody, unless the law requires us to share it."],
                    },
                ]}
            />
        ),
    },
    {
        id: "where",
        title: "Where your details go",
        body: (
            <>
                <P>
                    <strong>During a game</strong>, your name, number and answers travel from your
                    phone, over the room's Wi-Fi, to the host's laptop. They do not go over the
                    internet. Keeping that Wi-Fi secure is the church's job.
                </P>
                <P>
                    <strong>After a game</strong>, when the laptop has internet, it sends the
                    results to the cloud. The cloud is run on:
                </P>
                <Ul>
                    <li>
                        <strong>Supabase</strong>: the database, picture storage and admin sign-in;
                    </li>
                    <li>
                        <strong>Vercel</strong>: the web pages;
                    </li>
                    <li>
                        <strong>Cloudflare Turnstile</strong>: a check that a visitor is human. It
                        is used on teachers' question links only if we switch it on because of spam.
                    </li>
                    <li>
                        <strong>Cloudflare Tunnel</strong>: only if the host turns on online
                        joining. What people who join that way type and see then passes through
                        Cloudflare to the laptop, during the game.
                    </li>
                </Ul>
                <P>
                    These companies' computers may be outside Nigeria, so your details may be
                    processed abroad. We use them only to run Lo! Quiz, we choose providers that
                    publish security and data-protection commitments, and we send your details
                    nowhere else.
                </P>
            </>
        ),
    },
    {
        id: "keeping",
        title: "How long we keep it",
        body: (
            <>
                <Ul>
                    <li>
                        <strong>On the host's laptop:</strong> the laptop deletes its copy of a
                        game's names and numbers once the cloud confirms it has the results. Until
                        then it keeps them so nothing is lost. The host can also delete old games. A
                        results file the host saves is the host's to delete.
                    </li>
                    <li>
                        <strong>In the cloud:</strong> results and teachers' details are kept until
                        they are deleted. A church's admin can delete a whole game's results from
                        the results page, and we do so when asked (see{" "}
                        <A href="#your-rights">Your rights</A>). There is no automatic expiry yet,
                        so we ask churches to tell us when a class's results are no longer needed.
                    </li>
                    <li>
                        <strong>Attempt counts</strong> (used to stop abuse) are kept for one day.
                    </li>
                    <li>
                        <strong>In your browser:</strong> until you clear it (see{" "}
                        <A href="/cookies">Cookies and storage</A>).
                    </li>
                </Ul>
                <P>
                    Each game starts empty. We do not carry anyone's details from one game to the
                    next, and we do not recognise returning students.
                </P>
            </>
        ),
    },
    {
        id: "security",
        title: "Keeping it safe",
        body: (
            <>
                <Ul>
                    <li>The cloud pages use HTTPS (an encrypted connection).</li>
                    <li>
                        Only signed-in admins can read results. The database refuses everyone else,
                        and passwords are kept scrambled.
                    </li>
                    <li>
                        The secret keys that open the database stay on the server and are never sent
                        to a phone or browser.
                    </li>
                    <li>The host's dashboard on the laptop is protected by a PIN.</li>
                    <li>
                        A lost or stolen laptop can be switched off from the admin dashboard, so it
                        can no longer send results.
                    </li>
                </Ul>
                <P>
                    No system is perfectly safe. If a breach puts people's rights at risk, we will
                    tell the {REGULATOR.name} within 72 hours of finding out, and tell the people
                    affected where the law requires.
                </P>
            </>
        ),
    },
    {
        id: "children",
        title: "People under 18",
        body: (
            <>
                <P>
                    Lo! Quiz is for people aged 18 and over. Before a student joins a quiz, and
                    before a teacher sends a question, they must tick a box saying they are 18 or
                    older, as well as the agreement. Lo! Quiz cannot check anyone's age, so this
                    rests on what the person tells us, and on churches not inviting under-18s to
                    take part.
                </P>
                <P>
                    If someone under 18 does get in, a parent or guardian can ask us to see, correct
                    or delete their details (see <A href="#your-rights">Your rights</A>), and we
                    will delete them. We have also written{" "}
                    <A href="/privacy/students">a plain-words version of this policy</A> for
                    students and parents.
                </P>
            </>
        ),
    },
    {
        id: "your-rights",
        title: "Your rights",
        body: (
            <>
                <P>You can ask us, or the church that ran the quiz, to:</P>
                <Ul>
                    <li>tell you what details we hold about you, and give you a copy;</li>
                    <li>correct details that are wrong;</li>
                    <li>delete your details;</li>
                    <li>stop, or limit, how your details are used, or object to it;</li>
                    <li>take back a consent you gave.</li>
                </Ul>
                <H3>How to ask</H3>
                <Ul>
                    <li>
                        <strong>Start with your church.</strong> Ask the class teacher or the church
                        admin who ran the quiz. They are responsible for your details and can reach
                        us.
                    </li>
                    <li>
                        <strong>Or contact us</strong> (see <A href="#contact">Contact</A>). Say it
                        is a data request, and which church and class, and roughly when the game
                        was.
                    </li>
                    <li>
                        <strong>
                            Do not put names, phone numbers or other personal details in a public
                            message.
                        </strong>{" "}
                        Tell us you have a request and we will agree a private way to share them.
                    </li>
                </Ul>
                <P>
                    We may need to check who you are, and we may ask the church to confirm it, so
                    that nobody gets another person's details. We will reply as soon as we can. If
                    we cannot do something, for example because the law requires us to keep it, we
                    will say so and why.
                </P>
                <P>
                    If you are not happy with how we handled your details, you can complain to the{" "}
                    <A href={REGULATOR.url}>{REGULATOR.name}</A>.
                </P>
            </>
        ),
    },
    {
        id: "cookies",
        title: "Cookies and browser storage",
        body: (
            <P>
                We use no advertising or tracking cookies and no analytics. A few small things are
                kept in your browser so that sign-in and the quiz work. They are listed on the{" "}
                <A href="/cookies">Cookies and storage</A> page.
            </P>
        ),
    },
    {
        id: "changes",
        title: "Changes to this policy",
        body: (
            <P>
                If we change this policy, we will update this page and the date at the top. If a
                change matters to students or parents, we will also say so on the home page.
            </P>
        ),
    },
    {
        id: "contact",
        title: "Contact",
        body: (
            <>
                <P>
                    For questions, requests or concerns about your details, open an issue on our
                    public project page: <A href={CONTACT_URL}>{CONTACT_URL}</A>.
                </P>
                <Note>
                    <P>
                        That page is public. Please do not write names, phone numbers or other
                        personal details in it. Say what you need and we will arrange a private way
                        to share the rest.
                    </P>
                </Note>
            </>
        ),
    },
];

export default function PrivacyPage() {
    return (
        <LegalPage
            eyebrow="Privacy"
            title="Privacy policy"
            summary="What Lo! Quiz collects, why, who can see it, how long we keep it, and what you can ask us to do."
            sections={SECTIONS}
        />
    );
}
