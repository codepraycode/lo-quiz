import { Icon } from "@lo-quiz/ui";
import { cutoffValue, submissionsOpen } from "@/lib/submissions";
import { ActionButton } from "./ActionButton";
import { setExerciseStatus } from "./review-actions";
import { CutoffForm, SubmissionLink } from "./SubmissionControls";
import { replaceSubmissionLink, saveCutoff } from "./submission-actions";

type Props = {
    exercise: {
        id: string;
        status: string;
        submission_token: string;
        submission_cutoff: string | null;
        exercise_date: string;
    };
};

/** Teachers sending in questions: whether they can, and the link they use. */
export function SubmissionPanel({ exercise }: Props) {
    const { id, status, submission_token: token, submission_cutoff: cutoff } = exercise;
    // A ready, played or archived exercise takes no questions: the Ready panel says why.
    if (status !== "draft" && status !== "collecting") return null;

    return (
        <section className="space-y-3 rounded-2xl border border-ink/10 bg-white p-4 shadow-card">
            <h2 className="font-display text-lg font-bold">Questions from teachers</h2>
            {status === "draft" ? (
                <>
                    <p>Open this exercise to get a link that teachers can send questions with.</p>
                    <ActionButton action={setExerciseStatus.bind(null, id, "collecting")}>
                        Open for questions
                    </ActionButton>
                </>
            ) : (
                <>
                    <p>
                        {submissionsOpen(exercise)
                            ? "Open. Anyone with the link can send in questions."
                            : "Closed: the cut-off has passed. Change or clear it to reopen."}
                    </p>
                    <SubmissionLink path={`/submit/${token}`} />
                    {/* The settings are folded away: most visits only copy the link. */}
                    <details className="group rounded-xl border border-ink/10 bg-sand/50">
                        <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3 py-2.5 font-semibold">
                            Cut-off and link settings
                            <Icon
                                name="plus"
                                className="h-4 w-4 text-mist transition group-open:rotate-45"
                            />
                        </summary>
                        <div className="space-y-3 border-t border-ink/10 p-3">
                            {/* A new key shows the stored value again after it changes. */}
                            <CutoffForm
                                key={cutoff ?? ""}
                                value={cutoffValue(cutoff)}
                                quizDate={exercise.exercise_date}
                                save={saveCutoff.bind(null, id)}
                            />
                            <ActionButton
                                action={replaceSubmissionLink.bind(null, id)}
                                confirm="Make a new link? The old one stops working, for everyone who has it."
                            >
                                New link
                            </ActionButton>
                        </div>
                    </details>
                </>
            )}
        </section>
    );
}
