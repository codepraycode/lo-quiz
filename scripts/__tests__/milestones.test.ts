// Keeps docs/milestones.md consistent, so contributors can trust "Ready now".
import { describe, expect, test } from "bun:test";
import { join } from "node:path";

const text = await Bun.file(join(import.meta.dir, "../../docs/milestones.md")).text();

const cells = (line: string) =>
    line
        .split("|")
        .slice(1, -1)
        .map((cell) => cell.trim());

// Task rows: | Done | ID | Task | Level | Needs | Where |
const tasks = text
    .split("\n")
    .filter((line) => /^\| *(✅|⬜) *\| *M\d-\d\d *\|/.test(line))
    .map((line) => {
        const [done = "", id = "", , level = "", needs = ""] = cells(line);
        return { id, level, done: done === "✅", needs: needs.match(/M\d-\d\d/g) ?? [] };
    });
const byId = new Map(tasks.map((task) => [task.id, task]));
const isDone = (id: string) => byId.get(id)?.done === true;

describe("docs/milestones.md", () => {
    test("task IDs are unique and levels are known", () => {
        expect(tasks.length).toBeGreaterThan(0);
        expect(byId.size).toBe(tasks.length);
        for (const task of tasks) {
            expect(["🟢 Starter", "🟡 Intermediate", "🔴 Advanced"]).toContain(task.level);
        }
    });

    test("every needed task exists and nothing waits on itself", () => {
        const visit = (id: string, path: string[]) => {
            expect(byId.has(id), `${path.at(-1)} needs unknown task ${id}`).toBe(true);
            expect(path, `circle: ${[...path, id].join(" → ")}`).not.toContain(id);
            for (const next of byId.get(id)?.needs ?? []) visit(next, [...path, id]);
        };
        for (const task of tasks) visit(task.id, []);
    });

    test("a finished task has all it needs finished", () => {
        const wrong = tasks.filter((task) => task.done && !task.needs.every(isDone));
        expect(wrong.map((task) => task.id)).toEqual([]);
    });

    test("'Ready now' lists exactly the tasks that can be started", () => {
        const section = text.split("## Ready now")[1]?.split("\n## ")[0] ?? "";
        const listed: string[] = [...(section.match(/M\d-\d\d/g) ?? [])];
        const ready = tasks.filter((task) => !task.done && task.needs.every(isDone));
        expect(listed.sort()).toEqual(ready.map((task) => task.id).sort());
    });
});
