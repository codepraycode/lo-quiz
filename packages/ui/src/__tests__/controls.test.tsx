import { describe, expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { Segmented } from "../Segmented";
import { Stepper } from "../Stepper";
import { Toggle } from "../Toggle";

describe("Stepper", () => {
    const stepper = (value: number) =>
        renderToStaticMarkup(
            <Stepper
                label="Number of groups"
                unit="groups"
                min={2}
                max={6}
                value={value}
                onChange={() => {}}
            />,
        );

    test("shows the number, its unit and a name for screen readers", () => {
        const out = stepper(4);
        for (const part of ['value="4"', "groups", 'aria-label="Number of groups"']) {
            expect(out).toContain(part);
        }
    });

    test("cannot go below the smallest number", () => {
        const [less, more] = stepper(2).split("More:");
        expect(less).toContain('disabled=""');
        expect(more).not.toContain('disabled=""');
    });

    test("cannot go above the largest number", () => {
        const [less, more] = stepper(6).split("More:");
        expect(less).not.toContain('disabled=""');
        expect(more).toContain('disabled=""');
    });
});

describe("Toggle", () => {
    test("says whether it is on, for screen readers", () => {
        const on = renderToStaticMarkup(<Toggle label="Sound" checked onChange={() => {}} />);
        const off = renderToStaticMarkup(
            <Toggle label="Sound" checked={false} onChange={() => {}} />,
        );
        expect(on).toContain('aria-checked="true"');
        expect(off).toContain('aria-checked="false"');
        expect(on).toContain("Sound");
    });
});

describe("Segmented", () => {
    test("ticks only the chosen option", () => {
        const out = renderToStaticMarkup(
            <Segmented
                label="Moving on"
                name="advance"
                value="manual"
                options={[
                    { value: "autopilot", label: "Automatically" },
                    { value: "manual", label: "When I press Next" },
                ]}
                onChange={() => {}}
            />,
        );
        expect(out).toContain("Automatically");
        expect(out).toContain("When I press Next");
        expect(out.match(/checked=""/g)?.length).toBe(1);
        expect(out).toMatch(/value="manual"[^>]*checked=""|checked=""[^>]*value="manual"/);
    });
});
