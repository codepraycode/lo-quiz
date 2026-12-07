import { describe, expect, test } from "bun:test";
import { newQuestion } from "../questions";
import { teacherStore } from "../teacher-store";

function memory(start: Record<string, string> = {}) {
    const values = new Map(Object.entries(start));
    return () => ({
        getItem: (key: string) => values.get(key) ?? null,
        setItem: (key: string, value: string) => void values.set(key, value),
    });
}

describe("what a teacher's browser remembers", () => {
    test("who they are, and what they sent for each exercise", () => {
        const store = teacherStore(memory());
        store.remember({ name: "Ada Obi", phone: "08030000001" });
        store.addSent("a", { id: "1", editKey: "k1" });
        store.addSent("a", { id: "2", editKey: "k2" });

        expect(store.teacher()?.name).toBe("Ada Obi");
        expect(store.sent("a").map((s) => s.id)).toEqual(["1", "2"]);
        expect(store.sent("b")).toEqual([]);
    });

    test("a draft, until it is cleared", () => {
        const store = teacherStore(memory());
        store.saveDraft("a", { ...newQuestion(), prompt: "Half written" });
        expect(store.draft("a")?.prompt).toBe("Half written");
        expect(store.draft("b")).toBeNull();

        store.saveDraft("a", null);
        expect(store.draft("a")).toBeNull();
    });

    test("nothing, if what is stored is unreadable or storage is blocked", () => {
        expect(teacherStore(memory({ "lo-quiz:teacher": "{oops" })).teacher()).toBeNull();
        const blocked = teacherStore(() => {
            throw new Error("blocked");
        });
        blocked.remember({ name: "Ada Obi", phone: "08030000001" });
        expect(blocked.teacher()).toBeNull();
        expect(blocked.sent("a")).toEqual([]);
    });
});
