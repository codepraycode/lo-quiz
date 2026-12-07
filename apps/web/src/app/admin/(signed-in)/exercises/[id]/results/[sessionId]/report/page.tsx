import { button } from "@lo-quiz/ui";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { requireAdmin } from "@/lib/admin";
import { gameReport, REPORT_TITLES, type ReportName } from "@/lib/report";
import { loadGame } from "@/lib/session-results";

const BUTTON = button("soft");
const CELL = "px-2 py-2 align-top";
const NUMBER = `${CELL} text-right tabular-nums`;

/** "66.67%", or a dash where there is nothing to divide. */
const share = (value: number | null) => (value === null ? "—" : `${value.toFixed(2)}%`);

function Report({
    id,
    sessionId,
    name,
    children,
}: {
    id: string;
    sessionId: string;
    name: ReportName;
    children: ReactNode;
}) {
    return (
        <section className="space-y-3 rounded-2xl border border-white/10 bg-surface p-5 shadow-card">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-lg font-bold">{REPORT_TITLES[name]}</h2>
                {/* A plain link: this is a download, not a page. */}
                <a
                    href={`/admin/exercises/${id}/results/${sessionId}/report/${name}`}
                    download
                    className={BUTTON}
                >
                    Download CSV
                </a>
            </div>
            <div className="overflow-x-auto">{children}</div>
        </section>
    );
}

export default async function ReportPage({
    params,
}: PageProps<"/admin/exercises/[id]/results/[sessionId]/report">) {
    await requireAdmin();
    const { id, sessionId } = await params;
    const game = await loadGame(id, sessionId);
    if (!game) notFound();

    const { record, exercise, churchName } = game;
    const report = gameReport(record, exercise, churchName);
    const { participation, groups, mostMissed, categories } = report;
    const where = { id, sessionId };

    return (
        <section className="space-y-4">
            <Link
                href={`/admin/exercises/${id}/results`}
                className="text-sm text-mist transition hover:text-white"
            >
                ← Back to the results
            </Link>
            <h1 className="break-words font-display text-3xl font-bold tracking-tight">
                Reports: {exercise.title}
            </h1>
            <p className="text-mist">
                Played {report.played}. These count students and questions. They don't name anyone.
                Students who were removed are left out.
            </p>

            <Report {...where} name="participation">
                <p className="pb-2">
                    {participation.total.answered} of {participation.total.registered} students
                    answered at least one scored question ({share(participation.total.percentage)}).
                </p>
                <table className="w-full text-left">
                    <thead>
                        <tr className="text-mist">
                            <th className={CELL}>Group</th>
                            <th className={NUMBER}>Registered</th>
                            <th className={NUMBER}>Answered</th>
                            <th className={NUMBER}>Share</th>
                        </tr>
                    </thead>
                    <tbody>
                        {participation.groups.map((group) => (
                            <tr key={group.name} className="border-t border-white/10">
                                <td className={`${CELL} break-words`}>{group.name}</td>
                                <td className={NUMBER}>{group.registered}</td>
                                <td className={NUMBER}>{group.answered}</td>
                                <td className={NUMBER}>{share(group.percentage)}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                <table className="mt-4 w-full text-left">
                    <thead>
                        <tr className="text-mist">
                            <th className={CELL}>Question</th>
                            <th className={NUMBER}>Eligible</th>
                            <th className={NUMBER}>Answered</th>
                            <th className={NUMBER}>Share</th>
                        </tr>
                    </thead>
                    <tbody>
                        {participation.questions.map((q) => (
                            <tr key={q.number} className="border-t border-white/10">
                                <td className={`${CELL} break-words`}>
                                    {q.number}. {q.prompt}
                                </td>
                                <td className={NUMBER}>{q.eligible}</td>
                                <td className={NUMBER}>{q.answered}</td>
                                <td className={NUMBER}>{share(q.percentage)}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </Report>

            <Report {...where} name="groups">
                <table className="w-full text-left">
                    <thead>
                        <tr className="text-mist">
                            <th className={CELL}>Place</th>
                            <th className={CELL}>Group</th>
                            <th className={NUMBER}>Members</th>
                            {groups.columns.map((n) => (
                                <th key={n} className={NUMBER}>
                                    Q{n}
                                </th>
                            ))}
                            <th className={NUMBER}>Total</th>
                        </tr>
                    </thead>
                    <tbody>
                        {groups.rows.map((row) => (
                            <tr key={row.name} className="border-t border-white/10">
                                <td className={CELL}>{row.position}.</td>
                                <td className={`${CELL} break-words`}>{row.name}</td>
                                <td className={NUMBER}>{row.members}</td>
                                {row.scores.map((score, i) => (
                                    // biome-ignore lint/suspicious/noArrayIndexKey: one cell per question, in order.
                                    <td key={i} className={NUMBER}>
                                        {score}
                                    </td>
                                ))}
                                <td className={`${NUMBER} font-bold`}>{row.total}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </Report>

            <Report {...where} name="most-missed">
                {mostMissed.length === 0 ? (
                    <p>Every student got every scored question right.</p>
                ) : (
                    <table className="w-full text-left">
                        <thead>
                            <tr className="text-mist">
                                <th className={CELL}>Question</th>
                                <th className={CELL}>Category</th>
                                <th className={NUMBER}>Missed</th>
                                <th className={NUMBER}>Share</th>
                            </tr>
                        </thead>
                        <tbody>
                            {mostMissed.map((q) => (
                                <tr key={q.number} className="border-t border-white/10">
                                    <td className={`${CELL} break-words`}>
                                        {q.number}. {q.prompt}
                                    </td>
                                    <td className={CELL}>{q.category}</td>
                                    <td className={NUMBER}>
                                        {q.missed} of {q.eligible}
                                    </td>
                                    <td className={NUMBER}>{share(q.percentage)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </Report>

            <Report {...where} name="categories">
                {categories.length === 0 ? (
                    <p>No scored question was asked.</p>
                ) : (
                    <table className="w-full text-left">
                        <thead>
                            <tr className="text-mist">
                                <th className={CELL}>Category</th>
                                <th className={NUMBER}>Questions</th>
                                <th className={NUMBER}>Correct</th>
                                <th className={NUMBER}>Share</th>
                            </tr>
                        </thead>
                        <tbody>
                            {categories.map((c) => (
                                <tr key={c.name} className="border-t border-white/10">
                                    <td className={CELL}>{c.name}</td>
                                    <td className={NUMBER}>{c.questions}</td>
                                    <td className={NUMBER}>
                                        {c.correct} of {c.eligible}
                                    </td>
                                    <td className={NUMBER}>{share(c.percentage)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </Report>
        </section>
    );
}
