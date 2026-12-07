import { describe, expect, test } from "bun:test";
import type { DeviceProfile } from "@lo-quiz/shared";
import { createActivation } from "../activation";
import { memorySettings } from "../store";

const GB = 1024 ** 3;
const profile: DeviceProfile = {
    deviceName: "hall-laptop",
    os: "linux",
    osName: "Ubuntu",
    osVersion: "26.04",
    arch: "x64",
    cpuModel: "i5",
    cpuCores: 8,
    totalMemoryBytes: 8 * GB,
    freeDiskBytes: 20 * GB,
    consoleVersion: "1.0.0",
    fingerprint: "a".repeat(64),
};

const credential = `lqd_${"x".repeat(43)}`;
const accepted = {
    ok: true,
    data: { deviceId: "00000000-0000-0000-0000-000000000001", credential },
};

function setup({
    answer = accepted as unknown,
    cloudUrl = "https://quiz.example.com",
    device = profile,
} = {}) {
    const settings = memorySettings();
    const requests: { url: string; init: RequestInit }[] = [];
    const activation = createActivation({
        settings,
        cloudUrl,
        profile: () => device,
        fetch: async (url, init) => {
            requests.push({ url, init });
            if (answer instanceof Error) throw answer;
            return Response.json(answer);
        },
    });
    return { activation, settings, requests };
}

describe("activating the laptop", () => {
    test("sends the code and profile, and keeps the credential", async () => {
        const { activation, settings, requests } = setup();
        expect(activation.status().activated).toBe(false);

        const result = await activation.activate("abcd 2345");

        expect(result).toEqual({ activated: true, problems: [], warnings: [] });
        expect(requests[0]?.url).toBe("https://quiz.example.com/api/console/activate");
        expect(JSON.parse(String(requests[0]?.init.body))).toEqual({
            code: "ABCD2345",
            deviceProfile: profile,
        });
        expect(settings.get("deviceCredential")).toBe(credential);
        expect(settings.get("cloudUrl")).toBe("https://quiz.example.com");
        // The result goes to a screen, which must never see the credential.
        expect(JSON.stringify(result)).not.toContain(credential);
    });

    test("refuses a weak laptop without asking the cloud", async () => {
        const { activation, requests } = setup({ device: { ...profile, cpuCores: 1 } });
        const result = await activation.activate("ABCD2345");
        expect(result.activated).toBe(false);
        expect(result.problems).toEqual(["At least 2 processor cores are needed."]);
        expect(requests).toEqual([]);
    });

    test("passes on the cloud's refusal and its reasons", async () => {
        const refusal = { ok: false, code: "invalid_code", message: "That code is used." };
        const used = await setup({ answer: refusal }).activation.activate("ABCD2345");
        expect(used.problems).toEqual(["That code is used."]);

        const weak = { ...refusal, code: "ineligible", reasons: ["More memory."] };
        const result = await setup({ answer: weak }).activation.activate("ABCD2345");
        expect(result.problems).toEqual(["More memory."]);
    });

    test("no internet, and an answer that makes no sense", async () => {
        const offline = setup({ answer: new Error("offline") });
        expect((await offline.activation.activate("ABCD2345")).problems[0]).toContain("reach");
        const odd = setup({ answer: { hello: 1 } });
        expect((await odd.activation.activate("ABCD2345")).problems).toHaveLength(1);
        expect(odd.settings.get("deviceCredential")).toBeNull();
    });

    test("a failed try keeps an earlier activation", async () => {
        const { activation, settings } = setup({ answer: new Error("offline") });
        settings.set("deviceCredential", credential);
        expect((await activation.activate("ABCD2345")).activated).toBe(true);
        expect(settings.get("deviceCredential")).toBe(credential);
    });

    test("won't send over plain http, except to this laptop", async () => {
        const remote = setup({ cloudUrl: "http://quiz.example.com" });
        expect((await remote.activation.activate("ABCD2345")).problems[0]).toContain("https");
        expect(remote.requests).toEqual([]);

        const local = setup({ cloudUrl: "http://localhost:3000" });
        expect((await local.activation.activate("ABCD2345")).activated).toBe(true);
    });
});
