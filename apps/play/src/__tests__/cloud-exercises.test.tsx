import { describe, expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { CloudList } from "../host/CloudExercises";

const exercise = (title: string, downloadedVersion: number | null) => ({
    id: `id-${title}`,
    title,
    date: "2026-12-13",
    questionCount: 3,
    packageVersion: 2,
    downloadedVersion,
});

const html = (exercises: ReturnType<typeof exercise>[], problems: string[] = []) =>
    renderToStaticMarkup(
        <CloudList
            list={{ ok: true, usable: true, exercises, problems }}
            busy={null}
            problems={[]}
            download={() => {}}
        />,
    );

describe("the dashboard's list from the cloud", () => {
    test("offers a download, an update, or neither", () => {
        const out = html([exercise("New", null), exercise("Stale", 1), exercise("Done", 2)]);
        expect(out.match(/<button/g)).toHaveLength(2);
        expect(out).toContain(">Download</button>");
        expect(out).toContain(">Update</button>");
        expect(out).toContain("Downloaded");
    });

    test("says when nothing is ready, and shows why a list failed", () => {
        expect(html([])).toContain("Nothing is marked ready");
        const failed = html([], ["No internet."]);
        expect(failed).toContain("No internet.");
        expect(failed).not.toContain("Nothing is marked ready");
    });
});
