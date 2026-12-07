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
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-leaf/40 bg-leaf/10 p-4">
                <p className="min-w-0 flex-1 basis-56">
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
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-ink/10 bg-white p-4 shadow-card">
            <div className="min-w-0 flex-1 basis-56 space-y-1">
                <p className="font-semibold">
                    {approved === 0
                        ? "Approve or write a question to get ready."
                        : `${approved} approved ${approved === 1 ? "question" : "questions"}`}
                </p>
                {pending > 0 && (
                    <p className="text-sm text-mist">
                        {pending} still waiting for review won't be included.
                    </p>
                )}
                {!named && (
                    <p className="text-sm">
                        <Link href="/admin/branding" className="text-goldink underline">
                            Set the church name
                        </Link>{" "}
                        first.
                    </p>
                )}
            </div>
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
