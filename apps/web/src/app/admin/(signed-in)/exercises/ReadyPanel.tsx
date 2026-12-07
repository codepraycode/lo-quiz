import Link from "next/link";
import { ActionButton } from "./ActionButton";
import { setExerciseStatus } from "./review-actions";

type Props = {
    exerciseId: string;
    status: string;
    approved: number;
    pending: number;
    /** An admin has set the church name. */
    named: boolean;
};

/** Whether laptops can download this exercise, and the button that changes it. */
export function ReadyPanel({ exerciseId, status, approved, pending, named }: Props) {
    if (status === "ready") {
        return (
            <div className="space-y-2 rounded-2xl border border-leaf/40 bg-leaf/10 p-5">
                <p>
                    <strong className="text-leafink">Ready.</strong> Laptops can download it.
                    Changes you make now reach a laptop when it downloads again.
                </p>
                <ActionButton action={setExerciseStatus.bind(null, exerciseId, "collecting")}>
                    Reopen for changes
                </ActionButton>
            </div>
        );
    }
    // A played or archived exercise stays as it is.
    if (status !== "draft" && status !== "collecting") return null;

    return (
        <div className="space-y-2 rounded-2xl border border-ink/10 bg-white p-5 shadow-card">
            <p>
                {approved === 0
                    ? "Approve or write at least one question to mark this exercise ready."
                    : `${approved} approved ${approved === 1 ? "question" : "questions"}.`}
                {pending > 0 && ` ${pending} still waiting for review won't be included.`}
            </p>
            {!named && (
                <p>
                    <Link href="/admin/branding" className="text-goldink underline">
                        Set the church name
                    </Link>{" "}
                    first.
                </p>
            )}
            <ActionButton
                action={setExerciseStatus.bind(null, exerciseId, "ready")}
                disabled={approved === 0 || !named}
                primary
            >
                Mark ready
            </ActionButton>
        </div>
    );
}
