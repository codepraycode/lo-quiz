import { describe, expect, test } from "bun:test";
import { createHostPin } from "../host-pin";
import { setOnlineUrl } from "../online";
import { createPinLockout } from "../pin-lockout";
import { memorySettings } from "../store";

const works = async () => true;
const LINK = "https://abc.ngrok-free.app";

async function withPin(pin: string) {
    const settings = memorySettings();
    const hostPin = createHostPin(settings, createPinLockout(), () => 0);
    await hostPin.set(pin);
    return { settings, hostPin };
}

describe("online joining", () => {
    test("keeps the address of a link that reaches the console", async () => {
        const { settings } = await withPin("135790");
        expect(await setOnlineUrl(settings, `${LINK}/host?x=1`, works)).toBeNull();
        expect(settings.get("onlineUrl")).toBe(LINK);
        expect(await setOnlineUrl(settings, "", works)).toBeNull();
        expect(settings.get("onlineUrl")).toBe("");
    });

    test.each(["http://abc.ngrok-free.app", "abc.ngrok-free.app"])("refuses %s", async (typed) => {
        const { settings } = await withPin("135790");
        expect(await setOnlineUrl(settings, typed, works)).toContain("https://");
        expect(settings.get("onlineUrl")).toBeNull();
    });

    test("refuses a link that doesn't answer", async () => {
        const { settings } = await withPin("135790");
        const dead = async () => {
            throw new Error("offline");
        };
        expect(await setOnlineUrl(settings, LINK, dead)).toContain("ngrok");
    });

    test("needs a 6-digit PIN, and a shorter new one turns it off", async () => {
        const { settings, hostPin } = await withPin("1357");
        expect(await setOnlineUrl(settings, LINK, works)).toContain("6 digits");

        await hostPin.set("135790");
        await setOnlineUrl(settings, LINK, works);
        await hostPin.set("2468");
        expect(settings.get("onlineUrl")).toBe("");
    });
});
