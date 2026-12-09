import { button, CARD } from "@lo-quiz/ui";
import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { A, Ul } from "@/components/legal/prose";
import { OsLogo } from "@/components/OsLogo";
import { requireAdmin } from "@/lib/admin";
import { consoleDownloads, systemOf } from "@/lib/console-downloads";
import { CONSOLE_VERSIONS } from "@/lib/console-versions";

export const metadata: Metadata = { title: "Download" };

type File = NonNullable<ReturnType<typeof consoleDownloads>>["files"][number];

function Downloads({ files }: { files: File[] }) {
    return (
        <ul className="flex flex-wrap gap-3">
            {files.map((file) => (
                <li key={file.id} className="w-full sm:w-64">
                    <a
                        href={file.url}
                        className="flex h-full flex-col items-center gap-3 rounded-2xl border border-ink/10 bg-sand p-5 text-center transition hover:border-royal hover:shadow-card"
                    >
                        <OsLogo system={file.system} className="h-14 w-14" />
                        <span className="text-sm text-mist">
                            <span className="block font-display text-lg font-bold text-ink">
                                {file.label}
                            </span>
                            {file.detail}
                        </span>
                        <span className={`${button("primary")} w-full`}>Download</span>
                    </a>
                </li>
            ))}
        </ul>
    );
}

export default async function DownloadPage() {
    await requireAdmin();
    const version = CONSOLE_VERSIONS.latest;
    const downloads = consoleDownloads(version);
    const system = systemOf((await headers()).get("user-agent"));
    const files = downloads?.files ?? [];
    const mine = files.filter((file) => file.system === system);
    const others = files.filter((file) => file.system !== system);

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
                        {mine.length > 0 ? (
                            <>
                                <Downloads files={mine} />
                                <details>
                                    <summary className="cursor-pointer font-semibold text-royal">
                                        Other computers
                                    </summary>
                                    <div className="pt-3">
                                        <Downloads files={others} />
                                    </div>
                                </details>
                            </>
                        ) : (
                            <Downloads files={files} />
                        )}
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
                            Windows says "Smart App Control blocked" with no "Run anyway"? It must
                            be turned off in Windows Security.{" "}
                            <strong>
                                It can't be turned back on until Windows is installed afresh.
                            </strong>{" "}
                            See the <A href="/guide#install">host guide</A> first.
                        </li>
                        <li>
                            Windows Firewall: allow Lo! Quiz on <strong>Private networks</strong>,
                            or phones cannot reach the laptop.
                        </li>
                        <li>
                            Mac says "lo-quiz is damaged"? It is not: macOS marks downloaded
                            programs. In Terminal, go to the folder and run <code>xattr -cr .</code>
                            , <code>chmod +x lo-quiz cloudflared</code>, then <code>./lo-quiz</code>
                            . Full steps in the <A href="/guide#install">host guide</A>.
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
