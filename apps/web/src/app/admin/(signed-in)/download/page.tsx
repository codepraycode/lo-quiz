import { button, CARD } from "@lo-quiz/ui";
import type { Metadata } from "next";
import Link from "next/link";
import { A, Ul } from "@/components/legal/prose";
import { requireAdmin } from "@/lib/admin";
import { consoleDownloads } from "@/lib/console-downloads";
import { CONSOLE_VERSIONS } from "@/lib/console-versions";

export const metadata: Metadata = { title: "Download" };

export default async function DownloadPage() {
    await requireAdmin();
    const version = CONSOLE_VERSIONS.latest;
    const downloads = consoleDownloads(version);

    return (
        <div className="space-y-6">
            <h1 className="font-display text-3xl font-bold tracking-tight">Download Lo! Quiz</h1>
            <p>
                This is the program for the laptop that runs the game. Read the{" "}
                <A href="/guide">host guide</A> before your first quiz.
            </p>

            <section className={`${CARD} space-y-4 p-5`}>
                {downloads ? (
                    <>
                        <h2 className="font-display text-xl font-bold">Version {version}</h2>
                        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                            {downloads.files.map((file) => (
                                <li key={file.id} className="space-y-1">
                                    <a href={file.url} className={`${button("primary")} w-full`}>
                                        {file.label}
                                    </a>
                                    <p className="text-center text-sm text-mist">{file.detail}</p>
                                </li>
                            ))}
                        </ul>
                        <p className="text-sm">
                            <A href={downloads.notes}>What changed in this version</A>
                        </p>
                    </>
                ) : (
                    <p>There is no release yet. The downloads appear here with the first one.</p>
                )}
            </section>

            <div className="grid items-start gap-4 lg:grid-cols-2">
                <section className={`${CARD} space-y-3 p-5`}>
                    <h2 className="font-display text-xl font-bold">The first time you open it</h2>
                    <p>The program is not signed yet, so the computer may warn you.</p>
                    <Ul>
                        <li>Windows: click "More info", then "Run anyway".</li>
                        <li>
                            Windows Firewall: allow Lo! Quiz on <strong>Private networks</strong>,
                            or phones cannot reach the laptop.
                        </li>
                        <li>
                            Mac: open System Settings, then Privacy &amp; Security, and click "Open
                            anyway".
                        </li>
                    </Ul>
                </section>
                <section className={`${CARD} space-y-3 p-5`}>
                    <h2 className="font-display text-xl font-bold">Before Sunday</h2>
                    <Ul>
                        <li>
                            The laptop has at least 4 GB of memory (8 GB is better) and 1 GB of free
                            disk.
                        </li>
                        <li>
                            It is activated, with a code from the{" "}
                            <Link href="/admin/devices" className="font-semibold underline">
                                Devices page
                            </Link>
                            .
                        </li>
                        <li>The exercise is marked ready, and downloaded on the laptop.</li>
                        <li>The room has a Wi-Fi network that is not open to strangers.</li>
                        <li>A practice game with a few phones has worked in the room.</li>
                        <li>The laptop is charged, and its charger is packed.</li>
                    </Ul>
                </section>
            </div>
        </div>
    );
}
