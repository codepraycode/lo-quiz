import { button, ScriptureText } from "@lo-quiz/ui";
import Link from "next/link";
import { TYPE_NAMES, toQuestionValues } from "@/lib/questions";
import type { QuestionStatus } from "@/lib/review";
import { ActionButton } from "./ActionButton";
import { ApprovedList } from "./ApprovedList";
import { moveQuestion, reorderQuestions } from "./review-actions";

type Row = { id: string; prompt: string; status: string; submitter_name: string | null };

type Props = { exerciseId: string; exerciseStatus: string; questions: Row[] };

/** The exercise's questions, by where they are in review. */
export function QuestionList({ exerciseId, exerciseStatus, questions }: Props) {
    const page = `/admin/exercises/${exerciseId}`;
    const inStatus = (status: QuestionStatus) =>
        questions.filter((question) => question.status === status);
    const pending = inStatus("pending");
    const approved = inStatus("approved");
    const rejected = inStatus("rejected");

    const move = (question: Row, to: QuestionStatus) =>
        moveQuestion.bind(null, exerciseId, question.id, question.status, to);

    function details(question: Row) {
        const { type, options, correct, bibleRef } = toQuestionValues(question);
        return (
            <>
                <Link
                    href={`${page}?question=${question.id}`}
                    className="block break-words font-bold underline decoration-white/30"
                >
                    {question.prompt}
                </Link>
                <p className="text-sm text-mist">
                    {TYPE_NAMES[type]}
                    {question.submitter_name && ` · from ${question.submitter_name}`}
                </p>
                {bibleRef && (
                    <p className="text-sm">
                        <ScriptureText text={bibleRef} />
                    </p>
                )}
                {/* Reviewing needs the answers in view. True and False need no list. */}
                <p className="break-words text-sm">
                    {type === "true_false"
                        ? `Answer: ${correct === 0 ? "True" : "False"}`
                        : options.map((option, index) => (
                              <span
                                  // biome-ignore lint/suspicious/noArrayIndexKey: an option is its position.
                                  key={index}
                                  className={`mr-3 ${correct === index ? "font-bold text-leafink" : ""}`}
                              >
                                  {option.text}
                                  {correct === index && " ✓"}
                              </span>
                          ))}
                </p>
            </>
        );
    }

    return (
        <div className="space-y-5">
            <div className="flex justify-end">
                <Link href={`${page}?question=new`} className={button("primary")}>
                    New question
                </Link>
            </div>
            {questions.length === 0 && <p className="text-mist">No questions yet.</p>}
            {/* Each stage of review is a column on a laptop; a long one scrolls inside itself. */}
            <div className="grid items-start gap-x-8 gap-y-6 grid-cols-[repeat(auto-fit,minmax(min(100%,24rem),1fr))]">
                {pending.length > 0 && (
                    <div>
                        <h3 className="font-bold text-goldink">
                            Waiting for review ({pending.length})
                        </h3>
                        <ul className="mt-2 max-h-[min(36rem,65vh)] divide-y divide-ink/10 overflow-y-auto pr-1">
                            {pending.map((question) => (
                                <li key={question.id} className="space-y-2 py-3">
                                    {details(question)}
                                    <div className="flex flex-wrap gap-2">
                                        <ActionButton action={move(question, "approved")} primary>
                                            Approve
                                        </ActionButton>
                                        <ActionButton action={move(question, "rejected")}>
                                            Reject
                                        </ActionButton>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    </div>
                )}

                {approved.length > 0 && (
                    <div>
                        <h3 className="font-bold">
                            In the quiz, in playing order ({approved.length})
                        </h3>
                        <ApprovedList
                            reorder={reorderQuestions.bind(null, exerciseId)}
                            items={approved.map((question) => ({
                                id: question.id,
                                prompt: question.prompt,
                                content: (
                                    <div className="space-y-2">
                                        {details(question)}
                                        {/* A refusal is out of date once the status changes. */}
                                        <ActionButton
                                            key={exerciseStatus}
                                            action={move(question, "pending")}
                                        >
                                            Send back
                                        </ActionButton>
                                    </div>
                                ),
                            }))}
                        />
                    </div>
                )}

                {rejected.length > 0 && (
                    <details>
                        <summary className="cursor-pointer font-bold">
                            Rejected ({rejected.length})
                        </summary>
                        <ul className="mt-2 divide-y divide-ink/10">
                            {rejected.map((question) => (
                                <li key={question.id} className="space-y-2 py-3">
                                    {details(question)}
                                    <ActionButton action={move(question, "pending")}>
                                        Reconsider
                                    </ActionButton>
                                </li>
                            ))}
                        </ul>
                    </details>
                )}
            </div>
        </div>
    );
}
