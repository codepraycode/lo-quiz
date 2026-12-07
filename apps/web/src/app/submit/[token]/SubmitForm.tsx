"use client";

import { normaliseName, normalisePhone } from "@lo-quiz/shared";
import { type FormEvent, useEffect, useState } from "react";
import { QuestionEditor } from "@/components/QuestionEditor";
import { newQuestion, type QuestionValues } from "@/lib/questions";
import { type Teacher, teacherStore } from "@/lib/teacher-store";
import { startSubmissionUpload, submitQuestion } from "./actions";

const INPUT = "w-full rounded-lg border border-white/25 bg-white/10 px-3 py-3";
const store = teacherStore();

type Props = { token: string; exerciseId: string };

/** Name and phone once, then one question at a time. */
export function SubmitForm({ token, exerciseId }: Props) {
    // undefined until the browser's memory has been read.
    const [teacher, setTeacher] = useState<Teacher | null | undefined>(undefined);
    const [sent, setSent] = useState(0);

    useEffect(() => {
        setTeacher(store.teacher());
        setSent(store.sent(exerciseId).length);
    }, [exerciseId]);

    if (teacher === undefined) return null;
    if (teacher === null) {
        return (
            <WhoAreYou
                done={(who) => {
                    store.remember(who);
                    setTeacher(who);
                }}
            />
        );
    }

    async function save(values: QuestionValues, picture?: string | null) {
        const result = await submitQuestion(token, teacher, values, picture ?? null);
        if (!result.ok) return result.problem;
        store.addSent(exerciseId, { id: result.id, editKey: result.editKey });
        return null;
    }

    return (
        <div className="space-y-4">
            <p>
                Sending as <strong>{teacher.name}</strong>.{" "}
                <button type="button" className="underline" onClick={() => setTeacher(null)}>
                    Not you?
                </button>
            </p>
            {sent > 0 && (
                <p role="status" className="rounded-lg border border-mint p-3">
                    {sent === 1 ? "1 question sent" : `${sent} questions sent`} from this browser.
                    Thank you. You can add another below.
                </p>
            )}
            {/* A new key empties the form for the next question. */}
            <QuestionEditor
                key={sent}
                values={newQuestion()}
                imageUrl={null}
                save={save}
                startUpload={() => startSubmissionUpload(token)}
                onSaved={() => {
                    setSent((n) => n + 1);
                    window.scrollTo(0, 0);
                }}
                submitLabel="Send question"
                number={1}
                total={1}
            />
        </div>
    );
}

function WhoAreYou({ done }: { done: (teacher: Teacher) => void }) {
    const [problem, setProblem] = useState<string | null>(null);

    function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        const name = normaliseName(String(form.get("name") ?? ""));
        const phone = String(form.get("phone") ?? "");
        if (!name) return setProblem("Enter your name using letters (2 to 60 characters).");
        if (!normalisePhone(phone)) {
            return setProblem("Enter a Nigerian mobile number, like 0803 123 4567.");
        }
        done({ name, phone });
    }

    return (
        <form onSubmit={submit} noValidate className="space-y-3">
            <p>Tell us who you are. Only the admins see this.</p>
            <label className="block space-y-1">
                <span>Your full name</span>
                <input name="name" autoComplete="name" className={INPUT} />
            </label>
            <label className="block space-y-1">
                <span>Your phone number</span>
                <input name="phone" type="tel" autoComplete="tel" className={INPUT} />
            </label>
            <button type="submit" className="rounded-lg bg-gold px-5 py-3 font-bold text-night">
                Continue
            </button>
            {problem && (
                <p role="alert" className="text-coral">
                    {problem}
                </p>
            )}
        </form>
    );
}
