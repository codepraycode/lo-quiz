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
    };
};

/** Teachers sending in questions: whether they can, and the link they use. */
export function SubmissionPanel({ exercise }: Props) {
    const { id, status, submission_token: token, submission_cutoff: cutoff } = exercise;
    // A ready, played or archived exercise takes no questions: the Ready panel says why.
    if (status !== "draft" && status !== "collecting") return null;

    return (
        <section className="space-y-3 rounded-2xl border border-white/10 bg-surface p-5 shadow-card">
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
                    {/* A new key shows the stored value again after it changes. */}
                    <CutoffForm
                        key={cutoff ?? ""}
                        value={cutoffValue(cutoff)}
                        save={saveCutoff.bind(null, id)}
                    />
                    <ActionButton
                        action={replaceSubmissionLink.bind(null, id)}
                        confirm="Make a new link? The old one stops working, for everyone who has it."
                    >
                        New link
                    </ActionButton>
                </>
            )}
        </section>
    );
}
