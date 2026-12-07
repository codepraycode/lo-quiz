import { button, CHIP, Icon, iconButton, ScriptureText } from "@lo-quiz/ui";
import Link from "next/link";
import { TYPE_NAMES, toQuestionValues } from "@/lib/questions";
import type { QuestionStatus } from "@/lib/review";
import { ActionButton } from "./ActionButton";
import { ApprovedList } from "./ApprovedList";
import { moveQuestion, reorderQuestions } from "./review-actions";

type Row = { id: string; prompt: string; status: string; submitter_name: string | null };

type Props = { exerciseId: string; exerciseStatus: string; questions: Row[] };

/** A count beside a heading: how many questions are in that stage. */
const Count = ({ n, tone }: { n: number; tone: string }) => (
    <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${tone}`}>{n}</span>
);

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

    /** One question: what it asks, what kind it is, its answers, and the buttons for it. */
    function details(question: Row, actions: React.ReactNode) {
        const { type, options, correct, bibleRef } = toQuestionValues(question);
        // True and False are shown as two answers too, so every question reads the same way.
        const answers = type === "true_false" ? ["True", "False"] : options.map((o) => o.text);
        return (
            <div className="min-w-0 space-y-2">
                <Link
                    href={`${page}?question=${question.id}`}
                    className="block break-words font-semibold leading-snug transition hover:text-royal"
                >
                    {question.prompt}
                </Link>
                <div className="flex flex-wrap items-center gap-1.5 text-sm">
                    <span className={CHIP}>{TYPE_NAMES[type]}</span>
                    {bibleRef && <ScriptureText text={bibleRef} />}
                    {question.submitter_name && (
                        <span className="text-mist">from {question.submitter_name}</span>
                    )}
                </div>
                {/* Reviewing needs the answers in view, with the right one marked. */}
                <ul className="flex flex-wrap gap-1.5 text-sm">
                    {answers.map((text, index) => (
                        <li
                            // biome-ignore lint/suspicious/noArrayIndexKey: an answer is its position.
                            key={index}
                            className={`inline-flex max-w-full items-center gap-1 break-words rounded-lg border px-2 py-0.5 ${
                                correct === index
                                    ? "border-leaf/40 bg-leaf/10 font-semibold text-leafink"
                                    : "border-ink/10 bg-sand/70 text-ink/80"
                            }`}
                        >
                            {correct === index && <Icon name="check" className="h-3.5 w-3.5" />}
                            {text}
                            {correct === index && <span className="sr-only"> (correct)</span>}
                        </li>
                    ))}
                </ul>
                <div className="flex items-center justify-end gap-2">
                    <Link
                        href={`${page}?question=${question.id}`}
                        aria-label="Edit question"
                        title="Edit question"
                        className={iconButton("soft")}
                    >
                        <Icon name="pencil" />
                    </Link>
                    {actions}
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
                <p className="text-sm text-mist">
                    {questions.length === 0 ? "No questions yet." : "Tap a question to edit it."}
                </p>
                <Link href={`${page}?question=new`} className={`${button("primary")} shrink-0`}>
                    <Icon name="plus" />
                    New question
                </Link>
            </div>
            {/* Each stage of review is a column on a laptop; a long one scrolls inside itself. */}
            <div className="grid items-start gap-x-8 gap-y-6 grid-cols-[repeat(auto-fit,minmax(min(100%,24rem),1fr))]">
                {pending.length > 0 && (
                    <div>
                        <h3 className="flex items-center gap-2 font-bold text-goldink">
                            Waiting for review <Count n={pending.length} tone="bg-gold/20" />
                        </h3>
                        <ul className="mt-1 max-h-[min(36rem,65vh)] divide-y divide-ink/10 overflow-y-auto pr-1">
                            {pending.map((question) => (
                                <li key={question.id} className="py-3">
                                    {details(
                                        question,
                                        <>
                                            <ActionButton
                                                action={move(question, "rejected")}
                                                icon="x"
                                                look="no"
                                                label="Reject"
                                            >
                                                Reject
                                            </ActionButton>
                                            <ActionButton
                                                action={move(question, "approved")}
                                                icon="check"
                                                look="yes"
                                                label="Approve"
                                            >
                                                Approve
                                            </ActionButton>
                                        </>,
                                    )}
                                </li>
                            ))}
                        </ul>
                    </div>
                )}

                {approved.length > 0 && (
                    <div>
                        <h3 className="flex items-center gap-2 font-bold">
                            In the quiz, in playing order{" "}
                            <Count n={approved.length} tone="bg-royal/10 text-royal" />
                        </h3>
                        <ApprovedList
                            reorder={reorderQuestions.bind(null, exerciseId)}
                            items={approved.map((question) => ({
                                id: question.id,
                                prompt: question.prompt,
                                content: details(
                                    question,
                                    // A refusal is out of date once the status changes.
                                    <ActionButton
                                        key={exerciseStatus}
                                        action={move(question, "pending")}
                                        icon="undo"
                                        label="Send back for review"
                                    >
                                        Send back for review
                                    </ActionButton>,
                                ),
                            }))}
                        />
                    </div>
                )}

                {rejected.length > 0 && (
                    <details>
                        <summary className="flex cursor-pointer items-center gap-2 font-bold text-mist">
                            Rejected <Count n={rejected.length} tone="bg-ink/10" />
                        </summary>
                        <ul className="mt-1 divide-y divide-ink/10">
                            {rejected.map((question) => (
                                <li key={question.id} className="py-3">
                                    {details(
                                        question,
                                        <ActionButton
                                            action={move(question, "pending")}
                                            icon="undo"
                                            label="Reconsider"
                                        >
                                            Reconsider
                                        </ActionButton>,
                                    )}
                                </li>
                            ))}
                        </ul>
                    </details>
                )}
            </div>
        </div>
    );
}
