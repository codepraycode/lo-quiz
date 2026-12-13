import { describe, expect, test } from "bun:test";
import { signalLevel, wifiQrText } from "../network";

describe("signal bars", () => {
    test.each([
        [20, 4],
        [150, 4],
        [151, 3],
        [900, 2],
        [3000, 1],
        [null, 0],
    ])("a phone's reply in %p ms is %p bars", (ms, level) => {
        expect(signalLevel(ms, "local")).toBe(level as ReturnType<typeof signalLevel>);
    });

    test("the internet is allowed to be slower", () => {
        expect(signalLevel(450, "internet")).toBe(4);
    });
});

describe("the Wi-Fi QR code", () => {
    test("holds the name and password", () => {
        expect(wifiQrText("Hall", "secret123")).toBe("WIFI:T:WPA;P:secret123;S:Hall;;");
    });

    test("says when there is no password", () => {
        expect(wifiQrText("Hall", null)).toBe("WIFI:T:nopass;S:Hall;;");
    });

    test("escapes the characters that would end a part early", () => {
        // Each of \ ; , : " is written with a backslash before it.
        const expected = String.raw`WIFI:T:WPA;P:p\\a\,ss;S:A\;B\:\"C\";;`;
        expect(wifiQrText('A;B:"C"', String.raw`p\a,ss`)).toBe(expected);
    });
});
