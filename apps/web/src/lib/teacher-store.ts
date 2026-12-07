// What a teacher's browser remembers (spec §6.3): who they are, and the keys to the questions
// they sent. Storage may be blocked or hold anything, so nothing here is trusted or required.
import { z } from "zod";
import { type QuestionValues, questionValuesSchema } from "./questions";

const teacherSchema = z.object({ name: z.string(), phone: z.string() });
export type Teacher = z.infer<typeof teacherSchema>;

const sentSchema = z.array(z.object({ id: z.string(), editKey: z.string() }));
export type Sent = z.infer<typeof sentSchema>;

type Storage = Pick<globalThis.Storage, "getItem" | "setItem">;

const TEACHER = "lo-quiz:teacher";
const sentKey = (exerciseId: string) => `lo-quiz:sent:${exerciseId}`;
const draftKey = (exerciseId: string) => `lo-quiz:draft:${exerciseId}`;

function read<T>(storage: () => Storage, key: string, schema: z.ZodType<T>): T | null {
    try {
        return schema.parse(JSON.parse(storage().getItem(key) ?? ""));
    } catch {
        return null;
    }
}

function write(storage: () => Storage, key: string, value: unknown) {
    try {
        storage().setItem(key, JSON.stringify(value));
    } catch {
        // Private browsing or full: it is only a convenience.
    }
}

/** `storage` is asked for each time, because even reaching for it can throw. */
export function teacherStore(storage: () => Storage = () => window.localStorage) {
    const sent = (exerciseId: string): Sent => read(storage, sentKey(exerciseId), sentSchema) ?? [];
    return {
        teacher: () => read(storage, TEACHER, teacherSchema),
        remember: (teacher: Teacher) => write(storage, TEACHER, teacher),
        sent,
        /** The question being written, so closing the page doesn't lose it. Not its picture. */
        draft: (exerciseId: string) => read(storage, draftKey(exerciseId), questionValuesSchema),
        saveDraft: (exerciseId: string, values: QuestionValues | null) =>
            write(storage, draftKey(exerciseId), values),
        addSent: (exerciseId: string, entry: Sent[number]) =>
            write(storage, sentKey(exerciseId), [...sent(exerciseId), entry]),
    };
}
