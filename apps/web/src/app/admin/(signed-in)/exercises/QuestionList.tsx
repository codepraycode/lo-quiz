import Link from "next/link";
import { TYPE_NAMES } from "@/lib/questions";

type Row = { id: string; prompt: string; type: string; status: string };

const STATUS_NAMES: Record<string, string> = {
    pending: "Waiting for review",
    approved: "Approved",
    rejected: "Rejected",
};

export function QuestionList({ questions, page }: { questions: Row[]; page: string }) {
    return (
        <section className="mt-10">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-xl font-bold">Questions</h2>
                <Link
                    href={`${page}?question=new`}
                    className="rounded-lg bg-gold px-4 py-2 font-bold text-night"
                >
                    New question
                </Link>
            </div>
            {questions.length === 0 ? (
                <p className="mt-3 opacity-70">No questions yet.</p>
            ) : (
                <ol className="mt-3 divide-y divide-white/15">
                    {questions.map((question) => (
                        <li key={question.id}>
                            <Link href={`${page}?question=${question.id}`} className="block py-3">
                                <span className="block break-words font-bold">
                                    {question.prompt}
                                </span>
                                <span className="text-sm opacity-70">
                                    {TYPE_NAMES[question.type as keyof typeof TYPE_NAMES]} ·{" "}
                                    {STATUS_NAMES[question.status] ?? question.status}
                                </span>
                            </Link>
                        </li>
                    ))}
                </ol>
            )}
        </section>
    );
}
