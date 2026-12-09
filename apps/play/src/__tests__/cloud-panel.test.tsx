import { describe, expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { CloudView } from "../host/CloudPanel";

const quiet = {
    ok: true as const,
    activated: false,
    usable: false,
    revoked: false,
    problems: [] as string[],
    warnings: [] as string[],
    updateUrl: null as string | null,
};

const html = (changes: Partial<typeof quiet>) =>
    renderToStaticMarkup(
        <CloudView
            status={{ ...quiet, ...changes }}
            code=""
            setCode={() => {}}
            busy={null}
            failed={null}
            activate={() => {}}
            check={() => {}}
        />,
    );

describe("the dashboard's cloud panel", () => {
    test("says files still play when not activated, with nothing to check", () => {
        const out = html({});
        expect(out).toContain("You can still play exercise files");
        expect(out).not.toContain("Check now");
    });

    test("shows every reason and warning", () => {
        const out = html({ problems: ["One.", "Two."], warnings: ["Three."] });
        for (const part of ["One.", "Two.", "Three."]) expect(out).toContain(part);
    });

    test("a blocked laptop says why without being opened", () => {
        const out = html({ activated: true, problems: ["Revoked."] });
        expect(out.split("</summary>")[0]).toContain("Revoked.");
        expect(out).toContain("Check now");
    });

    test("the reason heads the panel once, even after a failed try", () => {
        const out = html({ activated: true, problems: ["No internet.", "Revoked."] });
        expect(out.split("</summary>")[0]).toContain("Revoked.");
        expect(out.split("Revoked.")).toHaveLength(2);
        expect(out.split("</summary>")[1]).toContain("No internet.");
    });

    test("an update is shown outside the folded part", () => {
        const out = html({ activated: true, usable: true, updateUrl: "https://example.com/get" });
        expect(out.split("<details")[0]).toContain("https://example.com/get");
    });

    test("a revoked laptop is not offered another activation", () => {
        const out = html({ activated: true, revoked: true, problems: ["Revoked."] });
        expect(out).toContain("Revoked.");
        expect(out).not.toContain("<form");
        expect(html({ activated: true, usable: true })).toContain("<form");
    });
});
