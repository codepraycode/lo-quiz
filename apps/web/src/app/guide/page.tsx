import type { Metadata } from "next";
import { LegalPage, type LegalSection } from "@/components/legal/LegalPage";
import { A, H3, Note, P, Ul } from "@/components/legal/prose";
import { shareCard } from "@/lib/site";

const title = "Host guide";
const description = "How to set up the laptop and run a Lo! Quiz game, step by step.";

export const metadata: Metadata = {
    title,
    description,
    alternates: { canonical: "/guide" },
    ...shareCard({ path: "/guide", title: `${title} · Lo! Quiz`, description }),
};

// Button and heading names are the game dashboard's own (apps/play/src/strings.ts).
const SECTIONS: LegalSection[] = [
    {
        id: "need",
        title: "What you need",
        body: (
            <Ul>
                <li>
                    A laptop with Windows 10 or newer, macOS 12 or newer, or 64-bit Linux, with at
                    least 4 GB of memory (8 GB is better) and 1 GB of free disk.
                </li>
                <li>A TV or projector, plugged into the laptop.</li>
                <li>A Wi-Fi network for the laptop and the students' phones.</li>
                <li>
                    Internet before the game, to activate the laptop and get the questions. The game
                    itself needs only the Wi-Fi.
                </li>
            </Ul>
        ),
    },
    {
        id: "install",
        title: "Install and open",
        body: (
            <>
                <Ul>
                    <li>
                        Ask an admin for the program. Admins get it from the Download page of the
                        dashboard.
                    </li>
                    <li>Unzip the folder and open "lo-quiz".</li>
                    <li>
                        The program is not signed yet. On Windows click "More info", then "Run
                        anyway". On a Mac open System Settings, then Privacy &amp; Security, and
                        click "Open anyway". On Linux run ./lo-quiz from a terminal.
                    </li>
                    <li>
                        A small window says Lo! Quiz is running. <strong>Keep it open.</strong> The
                        game dashboard opens in your browser.
                    </li>
                </Ul>
                <Note>
                    <P>
                        <strong>Windows Firewall:</strong> when it asks, allow Lo! Quiz on Private
                        networks. Without this, phones cannot reach the laptop.
                    </P>
                </Note>
            </>
        ),
    },
    {
        id: "once",
        title: "Set up the laptop once",
        body: (
            <Ul>
                <li>
                    Choose "Set a new PIN". It protects the dashboard, so keep it from students.
                </li>
                <li>
                    Open "Cloud", type the activation code an admin gives you, and press "Activate".
                    A code works once, for 15 minutes.
                </li>
            </Ul>
        ),
    },
    {
        id: "before",
        title: "Before each quiz",
        body: (
            <Ul>
                <li>With internet, press "Download" beside the exercise you will play.</li>
                <li>
                    If it says "Changed since you downloaded it", press "Update" to get the new
                    questions.
                </li>
                <li>
                    Connect to the room's Wi-Fi. Check the Wi-Fi name shown on the dashboard. If it
                    is empty or wrong, type it and press "Save".
                </li>
                <li>Read anything listed under "Before you start".</li>
                <li>
                    Once a week or more, open Lo! Quiz with internet. After 7 days without it,
                    downloaded exercises will not play until you connect and press "Check now" under
                    "Cloud".
                </li>
            </Ul>
        ),
    },
    {
        id: "run",
        title: "Run the game",
        body: (
            <>
                <Ul>
                    <li>Tick the host's agreement, then press "Open lobby".</li>
                    <li>
                        Press "Open TV screen", move that window to the TV, and press F for full
                        screen.
                    </li>
                    <li>
                        Students join the same Wi-Fi and scan the code on the TV. Change the
                        settings now if you need to.
                    </li>
                    <li>Press "Start the quiz".</li>
                    <li>
                        After each question press "Next question", unless it moves on by itself.
                    </li>
                </Ul>
                <H3>While it runs</H3>
                <Ul>
                    <li>You can pause between questions, never while one is open.</li>
                    <li>"Skip question" drops a question: it is not scored or asked again.</li>
                    <li>"End game" cannot be undone.</li>
                    <li>
                        To run the dashboard from your phone, add /host to the join address on the
                        TV and type the PIN.
                    </li>
                </Ul>
            </>
        ),
    },
    {
        id: "online",
        title: "People outside the room",
        body: (
            <>
                <Ul>
                    <li>
                        Install ngrok on the laptop and sign in to it once, following ngrok's own
                        instructions.
                    </li>
                    <li>Set a host PIN of 6 digits.</li>
                    <li>
                        Before opening the lobby, run "ngrok http 4747" and paste the https address
                        it shows under "Online joining" on the dashboard opened on the laptop. If
                        the dashboard says the game is on another port, use that number.
                    </li>
                    <li>
                        Send people the website and the game PIN. They tap "Join online", and "Visit
                        Site" if ngrok shows a warning.
                    </li>
                    <li>After the quiz, press "Turn off" and close ngrok.</li>
                </Ul>
                <Note>
                    <P>
                        This needs an activated laptop, a downloaded exercise and internet during
                        the game. If the internet drops, the room carries on over Wi-Fi.
                    </P>
                </Note>
            </>
        ),
    },
    {
        id: "after",
        title: "After the game",
        body: (
            <Ul>
                <li>
                    Connect to the internet. Results of a downloaded exercise are sent to the cloud
                    by themselves, and the laptop then deletes its copy of names and numbers.
                </li>
                <li>
                    With no internet, they are kept and sent later. You can also press "Save as a
                    file" and give the file to an admin. It holds names and phone numbers, so delete
                    it once it is uploaded.
                </li>
                <li>"Delete old games" clears practice games from the laptop.</li>
            </Ul>
        ),
    },
    {
        id: "trouble",
        title: "If something goes wrong",
        body: (
            <>
                <H3>A phone cannot open the page</H3>
                <Ul>
                    <li>Check it is on the same Wi-Fi and is not using mobile data.</li>
                    <li>Check the firewall allows Lo! Quiz.</li>
                    <li>
                        Some routers stop devices seeing each other ("client isolation"). Try a
                        phone's hotspot as the network.
                    </li>
                </Ul>
                <H3>The laptop or the program stops</H3>
                <P>Open Lo! Quiz again. The game comes back paused. Press "Resume".</P>
                <H3>The internet goes down</H3>
                <P>Carry on. A game in progress does not use it.</P>
                <H3>Anything else</H3>
                <P>
                    Tell us on the{" "}
                    <A href="https://github.com/codepraycode/lo-quiz/issues">project page</A>. It is
                    public, so leave out names and phone numbers.
                </P>
            </>
        ),
    },
];

export default function GuidePage() {
    return (
        <LegalPage
            eyebrow="For hosts"
            title={title}
            summary={description}
            sections={SECTIONS}
            dated={false}
        />
    );
}
