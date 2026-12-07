import { describe, expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { Icon } from "../Icon";
import { iconButton } from "../styles";

describe("Icon", () => {
    test("is a picture only, hidden from screen readers", () => {
        const html = renderToStaticMarkup(<Icon name="check" />);
        expect(html).toContain('aria-hidden="true"');
        expect(html).toContain("<path");
    });
});

describe("iconButton", () => {
    test("is a square a thumb can hit", () => {
        expect(iconButton()).toContain("h-10 w-10");
    });

    test("says yes in green and no in red", () => {
        expect(iconButton("yes")).toContain("leaf");
        expect(iconButton("no")).toContain("ember");
    });
});
