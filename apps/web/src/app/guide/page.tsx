import type { Metadata } from "next";
import { LegalPage, type LegalSection } from "@/components/legal/LegalPage";
import { A, H3, Note, Ol, P, Ul } from "@/components/legal/prose";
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
                        anyway". On a Mac follow "Opening it on a Mac" below. On Linux run ./lo-quiz
                        from a terminal.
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
                <H3>Opening it on a Mac</H3>
                <P>
                    macOS refuses unsigned programs, often with "lo-quiz is damaged and can't be
                    opened". The program is not damaged: macOS marks everything downloaded from the
                    internet, and this mark is what it objects to. Follow these steps in order.
                </P>
                <Ol>
                    <li>
                        Download the right one. Open the Apple menu, then About This Mac. "Chip:
                        Apple M1" (or M2, M3...) needs <strong>Mac (Apple chip)</strong>.
                        "Processor: Intel" needs <strong>Mac (Intel)</strong>.
                    </li>
                    <li>Double-click the downloaded zip file to unzip it.</li>
                    <li>
                        Open Terminal (press Cmd+Space, type Terminal, press Enter). Type{" "}
                        <code>cd </code> followed by a space, then drag the unzipped folder from
                        Finder into the Terminal window, and press Enter.
                    </li>
                    <li>
                        Type these three lines, pressing Enter after each:
                        <br />
                        <code>xattr -cr .</code>
                        <br />
                        <code>chmod +x lo-quiz cloudflared</code>
                        <br />
                        <code>./lo-quiz</code>
                    </li>
                    <li>
                        If macOS asks whether lo-quiz may accept incoming connections, choose{" "}
                        <strong>Allow</strong>. Without it, phones cannot reach the laptop.
                    </li>
                    <li>
                        The window says Lo! Quiz is running and the game dashboard opens in your
                        browser. <strong>Keep the Terminal window open.</strong> Next time, repeat
                        only the <code>cd</code> and <code>./lo-quiz</code> steps.
                    </li>
                </Ol>
                <P>If it still won't start:</P>
                <Ul>
                    <li>
                        <strong>"Killed: 9"</strong> on an Apple-chip Mac: type{" "}
                        <code>codesign --force --sign - lo-quiz cloudflared</code>, then{" "}
                        <code>./lo-quiz</code> again.
                    </li>
                    <li>
                        <strong>"Bad CPU type"</strong>: you downloaded the other kind of Mac.
                        Download the one from step 1.
                    </li>
                    <li>
                        <strong>"Permission denied"</strong>: step 4's <code>chmod</code> line fixes
                        it.
                    </li>
                </Ul>
                <H3>If Windows says "Smart App Control blocked part of this app"</H3>
                <P>
                    This is not the same as the blue "Windows protected your PC" box. It has no "Run
                    anyway" button, so the only way past it is to turn Smart App Control off:
                </P>
                <Ul>
                    <li>Open Windows Security.</li>
                    <li>Choose App &amp; browser control, then Smart App Control settings.</li>
                    <li>Choose Off, then open Lo! Quiz again.</li>
                </Ul>
                <Note>
                    <P>
                        <strong>Warning: this cannot be undone.</strong> Once Smart App Control is
                        turned off, Windows will not let you turn it back on until Windows is
                        installed afresh, which erases the computer's programs and settings. Only do
                        this on a computer you own and are happy to leave this way, and only if the
                        warning really is about Smart App Control. If you are unsure, use another
                        laptop instead.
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
                    <li>Set a host PIN of 6 digits.</li>
                    <li>
                        On the dashboard opened on the laptop, press "Turn on online joining" and
                        wait a few seconds.
                    </li>
                    <li>Send people the website and the game PIN. They tap "Join online".</li>
                    <li>After the quiz, press "Turn off". Closing Lo! Quiz also turns it off.</li>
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
        id: "stop",
        title: "Stopping Lo! Quiz",
        body: (
            <>
                <P>
                    Between games, press "Quit Lo! Quiz" at the top of the dashboard. It works from
                    the laptop itself, never during a game. If that isn't possible, use the way for
                    your system. A game that was running is saved, and the program offers to resume
                    it next time.
                </P>
                <Ul>
                    <li>
                        <strong>Any system:</strong> in the window where the program is running,
                        press <code>Ctrl+C</code>.
                    </li>
                    <li>
                        <strong>Windows:</strong> close the small window. If it is gone but the
                        program still runs, open Command Prompt and type{" "}
                        <code>taskkill /F /IM lo-quiz.exe</code>, then{" "}
                        <code>taskkill /F /IM cloudflared.exe</code>.
                    </li>
                    <li>
                        <strong>Mac:</strong> close the Terminal window, or open Terminal and type{" "}
                        <code>pkill -f lo-quiz</code>.
                    </li>
                    <li>
                        <strong>Linux:</strong> open a terminal and type{" "}
                        <code>pkill -f lo-quiz</code>.
                    </li>
                </Ul>
                <Note>
                    <P>
                        If you forced it to stop, also stop the online tunnel, or the public address
                        can stay open: <code>pkill cloudflared</code> on Mac and Linux, or the
                        second Windows command above. A normal stop does this by itself.
                    </P>
                </Note>
            </>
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
