"use client";

import { normaliseName } from "@lo-quiz/shared";
import { button, FIELD } from "@lo-quiz/ui";
import Link from "next/link";
import { type FormEvent, useCallback, useEffect, useRef, useState } from "react";
import { QuestionEditor } from "@/components/QuestionEditor";
import { newQuestion, type QuestionValues } from "@/lib/questions";
import type { OwnQuestion } from "@/lib/submit";
import { teacherProblem } from "@/lib/teacher-entry";
import { type Teacher, teacherStore } from "@/lib/teacher-store";
import { changeQuestion, listOwnQuestions, startSubmissionUpload, submitQuestion } from "./actions";
import { BotCheck } from "./BotCheck";

const INPUT = FIELD;
const store = teacherStore();

type Props = {
    token: string;
    exerciseId: string;
    /** Set when the bot check is switched on. */
    botCheckKey: string | null;
};

/** Name and phone once, then one question at a time. */
export function SubmitForm({ token, exerciseId, botCheckKey }: Props) {
    // undefined until the browser's memory has been read.
    const [teacher, setTeacher] = useState<Teacher | null | undefined>(undefined);
    const [sent, setSent] = useState(0);
    const [own, setOwn] = useState<OwnQuestion[]>([]);
    const [editing, setEditing] = useState<OwnQuestion | null>(null);
    // What the bot check produced. It works once, so each send asks for a new one.
    const proof = useRef<string | null>(null);
    const [checks, setChecks] = useState(0);
    const keepProof = useCallback((value: string | null) => {
        proof.current = value;
    }, []);

    const refresh = useCallback(async () => {
        const keys = store.sent(exerciseId);
        setSent(keys.length);
        // Without a connection the list is simply not shown.
        setOwn(await listOwnQuestions(token, keys).catch(() => []));
    }, [token, exerciseId]);

    useEffect(() => {
        setTeacher(store.teacher());
        refresh();
    }, [refresh]);

    const keepDraft = useCallback(
        (values: QuestionValues) => store.saveDraft(exerciseId, values),
        [exerciseId],
    );
    const upload = () => startSubmissionUpload(token);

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

    if (editing) {
        const key = store.sent(exerciseId).find((entry) => entry.id === editing.id);
        const done = () => {
            setEditing(null);
            refresh();
            window.scrollTo(0, 0);
        };
        return (
            <div className="space-y-4">
                <h2 className="font-display text-xl font-bold">Edit your question</h2>
                <QuestionEditor
                    key={editing.id}
                    values={editing.values}
                    imageUrl={editing.imageUrl}
                    save={(values, picture) => changeQuestion(token, key, values, picture)}
                    startUpload={upload}
                    onSaved={done}
                    onCancel={done}
                    number={1}
                    total={1}
                />
            </div>
        );
    }

    async function send(values: QuestionValues, picture?: string | null) {
        if (botCheckKey && !proof.current) {
            return "Wait for the robot check below to finish, then send again.";
        }
        const result = await submitQuestion(
            token,
            teacher,
            values,
            picture ?? null,
            proof.current,
        ).finally(() => setChecks((n) => n + 1));
        if (!result.ok) return result.problem;
        store.addSent(exerciseId, { id: result.id, editKey: result.editKey });
        return null;
    }

    return (
        <div className="space-y-4">
            <p>
                Sending as <strong>{teacher.name}</strong>.{" "}
                <button
                    type="button"
                    className="text-goldink underline underline-offset-4"
                    onClick={() => setTeacher(null)}
                >
                    Not you?
                </button>
            </p>
            {sent > 0 && (
                <p role="status" className="rounded-xl border border-leaf/40 bg-leaf/10 p-3">
                    {sent === 1 ? "1 question sent" : `${sent} questions sent`} from this browser.
                    Thank you. You can add another below.
                </p>
            )}
            {own.length > 0 && (
                <section className="space-y-2">
                    <h2 className="font-display text-lg font-bold">
                        Waiting for review. You can still change these.
                    </h2>
                    <ul className="divide-y divide-ink/10">
                        {own.map((question) => (
                            <li key={question.id} className="flex items-center gap-3 py-2">
                                <span className="min-w-0 flex-1 break-words">
                                    {question.values.prompt}
                                </span>
                                <button
                                    type="button"
                                    className={button("soft", "sm")}
                                    aria-label={`Edit: ${question.values.prompt}`}
                                    onClick={() => setEditing(question)}
                                >
                                    Edit
                                </button>
                            </li>
                        ))}
                    </ul>
                </section>
            )}
            {/* A new key empties the form for the next question. */}
            <QuestionEditor
                key={`question-${sent}`}
                values={store.draft(exerciseId) ?? newQuestion()}
                imageUrl={null}
                save={send}
                startUpload={upload}
                onChange={keepDraft}
                onSaved={() => {
                    store.saveDraft(exerciseId, null);
                    refresh();
                    window.scrollTo(0, 0);
                }}
                submitLabel="Send question"
                number={1}
                total={1}
            />
            {botCheckKey && (
                <BotCheck key={`check-${checks}`} siteKey={botCheckKey} onToken={keepProof} />
            )}
        </div>
    );
}

function WhoAreYou({ done }: { done: (teacher: Teacher) => void }) {
    const [problem, setProblem] = useState<string | null>(null);

    function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        const found = teacherProblem(
            String(form.get("name") ?? ""),
            String(form.get("phone") ?? ""),
            form.get("adult") === "on",
            form.get("agree") === "on",
        );
        if (found) return setProblem(found);
        // Both are valid now, so these cannot be null.
        const name = normaliseName(String(form.get("name")));
        const phone = String(form.get("phone"));
        if (!name) return;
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
            <label className="flex cursor-pointer items-start gap-3">
                <input
                    type="checkbox"
                    name="adult"
                    className="mt-0.5 h-5 w-5 shrink-0 accent-royal"
                />
                <span>I am 18 years old or older</span>
            </label>
            <label className="flex cursor-pointer items-start gap-3">
                <input
                    type="checkbox"
                    name="agree"
                    className="mt-0.5 h-5 w-5 shrink-0 accent-royal"
                />
                <span>
                    I agree to the{" "}
                    <Link href="/terms" className="underline">
                        terms of use
                    </Link>{" "}
                    and accept the{" "}
                    <Link href="/privacy" className="underline">
                        privacy policy
                    </Link>
                </span>
            </label>
            <button type="submit" className={button("primary")}>
                Continue
            </button>
            {problem && (
                <p role="alert" className="text-emberink">
                    {problem}
                </p>
            )}
        </form>
    );
}
