import { describe, expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { CloudView } from "../host/CloudPanel";

const html = (status: { activated: boolean; problems: string[]; warnings: string[] }) =>
    renderToStaticMarkup(
        <CloudView
            status={{ ok: true, ...status }}
            code=""
            setCode={() => {}}
            busy={false}
            failed={null}
            submit={() => {}}
        />,
    );

describe("the dashboard's cloud panel", () => {
    test("says files still play when not activated", () => {
        const out = html({ activated: false, problems: [], warnings: [] });
        expect(out).toContain("You can still play exercise files");
    });

    test("shows every reason and warning", () => {
        const out = html({ activated: false, problems: ["One.", "Two."], warnings: ["Three."] });
        for (const part of ["One.", "Two.", "Three."]) expect(out).toContain(part);
    });
});
