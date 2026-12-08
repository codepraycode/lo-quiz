import type { Metadata } from "next";
import { LegalPage, type LegalSection } from "@/components/legal/LegalPage";
import { A, H3, Note, P, Ul } from "@/components/legal/prose";
import { CONTACT_URL } from "@/lib/legal";
import { shareCard } from "@/lib/site";

const description =
    "The rules for using Lo! Quiz: for students, teachers who send in questions, and the church leaders who run quizzes.";

export const metadata: Metadata = {
    title: "Terms of use",
    description,
    alternates: { canonical: "/terms" },
    ...shareCard({ path: "/terms", title: "Terms of use · Lo! Quiz", description }),
};

const SECTIONS: LegalSection[] = [
    {
        id: "about",
        title: "About these terms",
        body: (
            <>
                <P>
                    These terms are the rules for using Lo! Quiz, a live group quiz for the RCCG
                    YAYA Sunday School, made by volunteers (the Lo! Quiz team, written here as
                    "we"). When you tick the agreement before joining or hosting a quiz, send in a
                    question, or sign in to the admin dashboard, you agree to them.
                </P>
                <P>
                    If you do not agree, please do not use Lo! Quiz. Joining a quiz is always your
                    choice.
                </P>
            </>
        ),
    },
    {
        id: "what-it-is",
        title: "What Lo! Quiz is",
        body: (
            <P>
                A church runs a quiz on a laptop in a room. Students join on their phones, answer in
                groups, and the TV shows the group standings. Church leaders prepare questions and
                see results in a cloud dashboard. It is made for Sunday School classes. It is not a
                general-purpose quiz service.
            </P>
        ),
    },
    {
        id: "who-can-use",
        title: "Who can use it",
        body: (
            <Ul>
                <li>
                    <strong>Students</strong> take part in quizzes run by their church or class.
                </li>
                <li>
                    <strong>You must be 18 or older</strong> to take part, whether you are a student
                    or a teacher. You tick a box to say so, as well as the agreement, before you
                    join a quiz or send a question. Lo! Quiz cannot check ages, so it counts on you
                    to be honest.
                </li>
                <li>
                    <strong>Teachers</strong> send in questions through a link that an admin shares
                    with them.
                </li>
                <li>
                    <strong>Admins</strong> are church leaders invited by the project lead. There is
                    no self sign-up.
                </li>
            </Ul>
        ),
    },
    {
        id: "students",
        title: "If you are a student",
        body: (
            <Ul>
                <li>Use your own real full name and your own phone number.</li>
                <li>Join once. One phone number can be used once in a game.</li>
                <li>Use a name that is respectful. The host may remove anyone who is not.</li>
                <li>
                    Answer for yourself. Do not try to cheat the game, for example with a program
                    that answers for you, or by trying to see answers early.
                </li>
                <li>Do not share the game PIN with people who are not in the room.</li>
            </Ul>
        ),
    },
    {
        id: "hosts",
        title: "If you run a quiz or use the dashboard",
        body: (
            <>
                <P>
                    Church leaders who run quizzes or use the admin dashboard are trusted with
                    students' details. If that is you, you agree to:
                </P>
                <Ul>
                    <li>not invite anyone under 18 to take part;</li>
                    <li>
                        use students' names, phone numbers and answers only for the class, and not
                        share them with people who do not need them;
                    </li>
                    <li>
                        use a Wi-Fi network that is not open to strangers, and keep the host PIN and
                        your admin password private;
                    </li>
                    <li>
                        delete results files you have saved or downloaded when you no longer need
                        them, and tell us when a class's results can be deleted from the cloud;
                    </li>
                    <li>
                        switch off a laptop (in the Devices page) that is lost, stolen or no longer
                        used;
                    </li>
                    <li>
                        answer a student's or parent's request about their details, with our help
                        (see the <A href="/privacy#your-rights">privacy policy</A>).
                    </li>
                </Ul>
                <P>
                    You are responsible for what is done with your admin account. If you think
                    someone else has your password, tell us straight away.
                </P>
            </>
        ),
    },
    {
        id: "teachers",
        title: "If you send in questions",
        body: (
            <>
                <Ul>
                    <li>Only send questions you wrote, or have the right to use.</li>
                    <li>
                        Bible translations and many study materials are copyrighted. Quote only what
                        you are allowed to, or use a translation that is free to quote.
                    </li>
                    <li>Only send pictures you own or have permission to use.</li>
                    <li>
                        Keep questions truthful, respectful and suitable for a church class. Do not
                        send anything hateful, harassing, misleading or unlawful.
                    </li>
                </Ul>
                <P>
                    You keep the rights to your questions. By sending one, you give the church, and
                    us, permission to use it, edit it, and show it in quizzes. Admins decide which
                    questions are used and may change or reject any of them.
                </P>
            </>
        ),
    },
    {
        id: "acceptable-use",
        title: "What nobody may do",
        body: (
            <>
                <Ul>
                    <li>Break the law, or use Lo! Quiz to harm, harass or deceive anyone.</li>
                    <li>
                        Try to get into admin pages or other people's details, or look for ways
                        round the sign-in or the limits.
                    </li>
                    <li>
                        Overload the service, for example with automated requests, or try to send
                        spam through question links.
                    </li>
                    <li>Pretend to be someone else.</li>
                    <li>Use Lo! Quiz in a way that makes it worse for other people.</li>
                </Ul>
                <Note>
                    <P>
                        <strong>Found a security problem?</strong> Thank you. Please tell us on our{" "}
                        <A href={CONTACT_URL}>project page</A> without writing the technical details
                        in public. Say you have a security concern and we will agree a private way
                        to hear it.
                    </P>
                </Note>
            </>
        ),
    },
    {
        id: "software",
        title: "The software, names and logos",
        body: (
            <>
                <P>
                    The Lo! Quiz software is open source under the MIT licence, so anyone may read,
                    use and improve it under that licence.
                </P>
                <P>
                    The names and logos of the Redeemed Christian Church of God (RCCG) and the Young
                    Adults &amp; Youths Sunday School (YAYA) belong to their owners. They are not
                    covered by the software licence, and using them outside Lo! Quiz needs their
                    owners' permission.
                </P>
            </>
        ),
    },
    {
        id: "availability",
        title: "Availability and changes",
        body: (
            <>
                <P>
                    Lo! Quiz is free and run by volunteers. We work to keep it running, but we
                    cannot promise it will always be available, error-free or unchanged. A game runs
                    on the host's laptop and does not need the internet, so a cloud outage does not
                    stop a game in progress. We may change, pause or end any part of the service.
                </P>
            </>
        ),
    },
    {
        id: "liability",
        title: "Our responsibility",
        body: (
            <>
                <P>
                    Lo! Quiz is provided "as it is". To the fullest extent the law allows, we are
                    not responsible for losses that come from using it or not being able to use it,
                    including a game that goes wrong, results that are lost, or a decision made on
                    the results.
                </P>
                <P>
                    Nothing in these terms limits any right you have under Nigerian law that cannot
                    be limited, or our responsibility for anything the law does not allow us to
                    exclude.
                </P>
            </>
        ),
    },
    {
        id: "privacy",
        title: "Your details",
        body: (
            <P>
                How we handle your details is explained in the <A href="/privacy">privacy policy</A>
                , <A href="/privacy/students">in plain words for students and parents</A>, and on
                the <A href="/cookies">cookies and storage</A> page. They are part of these terms.
            </P>
        ),
    },
    {
        id: "ending",
        title: "Ending access",
        body: (
            <P>
                A host may remove a student from a game. We may remove content, switch off a laptop,
                or close an admin account if these terms are broken or if it is needed to keep
                people's details safe. You can stop using Lo! Quiz at any time. Admins who want to
                leave can ask us to close their account.
            </P>
        ),
    },
    {
        id: "changes",
        title: "Changes to these terms",
        body: (
            <P>
                We may update these terms. The date at the top shows when they last changed. If you
                keep using Lo! Quiz after a change, you accept the new terms. If a change matters to
                students or parents, we will say so on the home page.
            </P>
        ),
    },
    {
        id: "law",
        title: "Law and disagreements",
        body: (
            <>
                <P>
                    These terms follow the laws of the Federal Republic of Nigeria. If there is a
                    disagreement, please talk to us first so we can try to settle it fairly. If it
                    cannot be settled that way, the courts of Nigeria can decide it.
                </P>
                <H3>Contact</H3>
                <P>
                    Our project page is <A href={CONTACT_URL}>{CONTACT_URL}</A>. It is public, so
                    please do not write personal details there.
                </P>
            </>
        ),
    },
];

export default function TermsPage() {
    return (
        <LegalPage
            eyebrow="Terms"
            title="Terms of use"
            summary="The rules for using Lo! Quiz: for students, teachers who send in questions, and the church leaders who run quizzes."
            sections={SECTIONS}
        />
    );
}
