import { describe, expect, test } from "bun:test";
import { memorySettings } from "../store";
import { readWifiName, rememberWifi, wifiKey, wifiQr } from "../wifi";

const prints = (output: string) => async () => output;

describe("reading the Wi-Fi name", () => {
    test("on Linux, takes the network in use", async () => {
        const output = "no:Neighbour\nyes:Church\\: Hall\n";
        expect(await readWifiName("linux", prints(output))).toBe("Church: Hall");
    });

    test("on Windows, takes the SSID and not the BSSID", async () => {
        const output = "    Name  : Wi-Fi\r\n    SSID  : Church Hall\r\n    BSSID : aa:bb\r\n";
        expect(await readWifiName("win32", prints(output))).toBe("Church Hall");
    });

    test("on a Mac, reads the summary, unless the name is hidden", async () => {
        const summary = (name: string) => prints(`  BSSID : aa:bb\n  SSID : ${name}\n`);
        expect(await readWifiName("darwin", summary("Church Hall"))).toBe("Church Hall");
        expect(await readWifiName("darwin", summary("<redacted>"))).toBeNull();
    });

    test("is empty with no Wi-Fi, no command or an unknown system", async () => {
        expect(await readWifiName("linux", prints("no:Neighbour\n"))).toBeNull();
        const missing = async () => {
            throw new Error("not found");
        };
        expect(await readWifiName("linux", missing)).toBeNull();
        expect(await readWifiName("freebsd", prints("yes:x"))).toBeNull();
    });
});

describe("remembering it", () => {
    test("a new network replaces the name, but the host's own wording stays", () => {
        const settings = memorySettings();
        expect(rememberWifi(settings, "HALL-5G")).toBe(true);
        expect(settings.get("wifiName")).toBe("HALL-5G");

        settings.set("wifiName", "Church Hall");
        expect(rememberWifi(settings, "HALL-5G")).toBe(false);
        expect(rememberWifi(settings, null)).toBe(false);
        expect(settings.get("wifiName")).toBe("Church Hall");

        expect(rememberWifi(settings, "Vestry")).toBe(true);
        expect(settings.get("wifiName")).toBe("Vestry");
    });
});

describe("the joining code", () => {
    const before = { wifiName: "Hall", key: "wpa:secret123" };

    test("keeps the password for the same network only", () => {
        expect(wifiKey(before, { wifiName: "Hall" })).toBe("wpa:secret123");
        expect(wifiKey(before, { wifiName: "Vestry" })).toBe("");
        expect(wifiKey(before, { wifiName: "Hall", password: "" })).toBe("");
        expect(wifiKey(before, { wifiName: "Vestry", open: true })).toBe("open");
    });

    test("is dropped when the laptop moves to another network", () => {
        const settings = memorySettings();
        rememberWifi(settings, "Hall");
        expect(wifiQr(settings)).toBeUndefined();
        settings.set("wifiKey", "wpa:secret123");
        expect(wifiQr(settings)).toBe("WIFI:T:WPA;P:secret123;S:Hall;;");
        rememberWifi(settings, "Vestry");
        expect(wifiQr(settings)).toBeUndefined();
    });
});
