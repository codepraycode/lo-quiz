import type { Metadata } from "next";
import { LegalPage, type LegalSection } from "@/components/legal/LegalPage";
import { A, Note, P, Ul } from "@/components/legal/prose";
import { CONTACT_URL } from "@/lib/legal";
import { shareCard } from "@/lib/site";

const description =
    "Your privacy in plain words, for students and parents: what Lo! Quiz asks for, who sees it, and what you can do.";

export const metadata: Metadata = {
    title: "Privacy for students and parents",
    description,
    alternates: { canonical: "/privacy/students" },
    ...shareCard({
        path: "/privacy/students",
        title: "Privacy for students and parents · Lo! Quiz",
        description,
    }),
};

const SECTIONS: LegalSection[] = [
    {
        id: "what-we-ask",
        title: "What we ask for",
        body: (
            <>
                <P>To join a quiz we ask for two things:</P>
                <Ul>
                    <li>
                        <strong>Your full name.</strong> So your answers are counted for you, and
                        your class leaders know who is who.
                    </li>
                    <li>
                        <strong>Your phone number</strong> (a Nigerian number). So two people with
                        the same name are not mixed up, and so you can get back in if your phone
                        reloads.
                    </li>
                </Ul>
                <P>
                    That is all. We do not ask for your address, birthday, photo or where you are.
                    We do not call you or text you.
                </P>
            </>
        ),
    },
    {
        id: "who-sees",
        title: "Who can see your name and answers",
        body: (
            <Ul>
                <li>
                    <strong>The big screen (TV)</strong> shows only <em>group</em> names and{" "}
                    <em>group</em> scores. Never your name, never your own score.
                </li>
                <li>
                    <strong>Your classmates</strong> see the same group scores. They never see your
                    answers.
                </li>
                <li>
                    <strong>You</strong> see whether your own answer was right.
                </li>
                <li>
                    <strong>The host</strong> (the person running the game) sees your name, the last
                    four digits of your number and your group while people join. They do not see
                    your answers.
                </li>
                <li>
                    <strong>Church admins</strong> who are signed in can see the full results after
                    the game, with names and answers. That is how a class leader can see how the
                    class did.
                </li>
            </Ul>
        ),
    },
    {
        id: "never",
        title: "What we never do",
        body: (
            <Ul>
                <li>We never sell your details.</li>
                <li>We never show you ads.</li>
                <li>We never track you or follow you around the internet.</li>
                <li>We never use your details for anything except the quiz.</li>
                <li>
                    We never carry your details from one game to the next. Every game starts empty.
                </li>
            </Ul>
        ),
    },
    {
        id: "how-long",
        title: "How long we keep it",
        body: (
            <P>
                After a game, the results are kept safely in the cloud so class leaders can look at
                them. They stay until someone asks for them to be deleted. You can ask any time (see
                below).
            </P>
        ),
    },
    {
        id: "under-18",
        title: "You must be 18 or older",
        body: (
            <>
                <Note>
                    <P>
                        <strong>Lo! Quiz is for people aged 18 and over.</strong> Before you join,
                        you tick a box to say you are 18 or older. The quiz cannot check your age,
                        so it counts on you to be honest. If you are under 18, please do not join.
                        Tell your church or class teacher.
                    </P>
                </Note>
                <P>
                    <strong>Parents and guardians:</strong> if your child's details ended up in a
                    quiz, you can ask to see, correct or delete them at any time. See how in the{" "}
                    <A href="/privacy#your-rights">full privacy policy</A>.
                </P>
            </>
        ),
    },
    {
        id: "choices",
        title: "Your choices",
        body: (
            <Ul>
                <li>
                    You do not have to join. It is your choice, and you tick a box on your phone to
                    say you agree before you can.
                </li>
                <li>You can ask the host to remove you from a game.</li>
                <li>You can ask to see your details, fix them, or have them deleted.</li>
                <li>
                    If you are unhappy, you can talk to your class teacher, or complain to the{" "}
                    <A href="https://ndpc.gov.ng">Nigeria Data Protection Commission</A>.
                </li>
            </Ul>
        ),
    },
    {
        id: "ask",
        title: "Questions?",
        body: (
            <>
                <P>
                    Ask your class teacher first. You can also reach the Lo! Quiz team on our
                    project page: <A href={CONTACT_URL}>{CONTACT_URL}</A>.
                </P>
                <P>
                    That page is public, so please do not write your name or phone number there.
                    Just say you have a question and we will find a private way to talk.
                </P>
                <P>
                    The full version is in the <A href="/privacy">privacy policy</A>.
                </P>
            </>
        ),
    },
];

export default function StudentsPrivacyPage() {
    return (
        <LegalPage
            eyebrow="Privacy, in plain words"
            title="Your privacy, for students and parents"
            summary="Short and simple: what Lo! Quiz asks for, who sees it, and what you can do."
            sections={SECTIONS}
        />
    );
}
