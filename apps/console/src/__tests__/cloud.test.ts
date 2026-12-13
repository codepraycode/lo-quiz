import { describe, expect, test } from "bun:test";
import type { DeviceProfile } from "@lo-quiz/shared";
import { z } from "zod";
import { createCloud, OFFLINE_GRACE_MS, RELEASES_URL } from "../cloud";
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
const status = (changes: object = {}) => ({
    ok: true,
    data: {
        status: "active",
        latestVersion: "1.0.0",
        minimumVersion: "1.0.0",
        serverTime: 1,
        ...changes,
    },
});
const refusal = (code: string, message = "No.") => ({ ok: false, code, message });

/** A cloud whose answers can be changed part way. An Error means it can't be reached. */
function setup({ cloudUrl = "https://quiz.example.com", device = profile } = {}) {
    const settings = memorySettings();
    const requests: { url: string; init: RequestInit }[] = [];
    const answers = { activate: accepted as unknown, status: status() as unknown };
    const time = { now: 1_000_000 };
    const make = (overrides: { cloudUrl?: string; version?: string } = {}) =>
        createCloud({
            settings,
            cloudUrl: overrides.cloudUrl ?? cloudUrl,
            version: overrides.version ?? "1.0.0",
            profile: () => device,
            fingerprint: () => device.fingerprint,
            now: () => time.now,
            fetch: async (url, init) => {
                requests.push({ url, init });
                const answer = url.endsWith("/status") ? answers.status : answers.activate;
                if (answer instanceof Error) throw answer;
                return Response.json(answer);
            },
        });
    return { cloud: make(), make, settings, requests, answers, time };
}

describe("activating the laptop", () => {
    test("sends the code and profile, keeps the credential, then checks", async () => {
        const { cloud, settings, requests } = setup();
        expect((await cloud.status()).activated).toBe(false);

        const result = await cloud.activate("abcd 2345");

        expect(result).toMatchObject({ activated: true, usable: true, problems: [] });
        expect(requests.map((r) => r.url)).toEqual([
            "https://quiz.example.com/api/console/activate",
            "https://quiz.example.com/api/console/status",
        ]);
        expect(JSON.parse(String(requests[0]?.init.body))).toEqual({
            code: "ABCD2345",
            deviceProfile: profile,
        });
        expect(requests[1]?.init.headers).toEqual({
            Authorization: `Bearer ${credential}`,
            "X-LoQuiz-Fingerprint": profile.fingerprint,
            "X-LoQuiz-Version": "1.0.0",
        });
        expect(settings.get("deviceCredential")).toBe(credential);
        // The result goes to a screen, which must never see the credential.
        expect(JSON.stringify(result)).not.toContain(credential);
    });

    test("refuses a weak laptop without asking the cloud", async () => {
        const { cloud, requests } = setup({ device: { ...profile, cpuCores: 1 } });
        const result = await cloud.activate("ABCD2345");
        expect(result.problems).toEqual(["At least 2 processor cores are needed."]);
        expect(requests).toEqual([]);
    });

    test("passes on the cloud's refusal and its reasons", async () => {
        const { cloud, answers } = setup();
        answers.activate = refusal("invalid_code", "That code is used.");
        expect((await cloud.activate("ABCD2345")).problems).toEqual(["That code is used."]);
        answers.activate = { ...refusal("ineligible"), reasons: ["More memory."] };
        expect((await cloud.activate("ABCD2345")).problems).toEqual(["More memory."]);
    });

    test("no internet, and an answer that makes no sense", async () => {
        const { cloud, answers, settings } = setup();
        answers.activate = new Error("offline");
        expect((await cloud.activate("ABCD2345")).problems[0]).toContain("reach");
        answers.activate = { hello: 1 };
        expect((await cloud.activate("ABCD2345")).problems).toHaveLength(1);
        expect(settings.get("deviceCredential")).toBeNull();
    });

    test("won't send over plain http, except to this laptop", async () => {
        const remote = setup({ cloudUrl: "http://quiz.example.com" });
        expect((await remote.cloud.activate("ABCD2345")).problems[0]).toContain("https");
        expect(remote.requests).toEqual([]);
        const local = setup({ cloudUrl: "http://localhost:3000" });
        expect((await local.cloud.activate("ABCD2345")).activated).toBe(true);
    });

    test("a credential never goes to another cloud", async () => {
        const { cloud, make, requests } = setup();
        await cloud.activate("ABCD2345");
        requests.length = 0;

        const other = make({ cloudUrl: "https://elsewhere.example.com" });
        expect(await other.check()).toMatchObject({ activated: false, usable: false });
        expect(requests).toEqual([]);
    });
});

describe("the status check", () => {
    async function activated() {
        const all = setup();
        await all.cloud.activate("ABCD2345");
        return all;
    }

    test("a revoked laptop stays revoked, even offline and after a restart", async () => {
        const { cloud, make, answers } = await activated();
        answers.status = status({ status: "revoked" });
        expect(await cloud.check()).toMatchObject({
            activated: true,
            usable: false,
            revoked: true,
        });

        answers.status = new Error("offline");
        const restarted = await make().check();
        expect(restarted.usable).toBe(false);
        expect(restarted.revoked).toBe(true);
        expect(restarted.problems.join()).toContain("revoked");
    });

    test.each(["unauthorized", "device_mismatch"])("%s means not recognised", async (code) => {
        const { cloud, answers } = await activated();
        answers.status = refusal(code);
        const result = await cloud.check();
        expect(result.usable).toBe(false);
        expect(result.problems.join()).toContain("doesn't recognise");
    });

    test("a cloud fault changes nothing it knew", async () => {
        const { cloud, answers } = await activated();
        answers.status = refusal("server_error", "The cloud had a problem.");
        expect(await cloud.check()).toMatchObject({
            usable: true,
            problems: ["The cloud had a problem."],
        });
    });

    test("offline is fine for 7 days from the last answer, then not", async () => {
        const { cloud, answers, time } = await activated();
        answers.status = new Error("offline");

        time.now += OFFLINE_GRACE_MS;
        expect((await cloud.check()).usable).toBe(true);
        time.now += 1;
        const late = await cloud.check();
        expect(late.usable).toBe(false);
        expect(late.problems.join()).toContain("7 days");

        answers.status = status();
        expect((await cloud.check()).usable).toBe(true);
    });

    test("version rules, applied again when the program changes", async () => {
        const { cloud, make, answers } = await activated();
        answers.status = status({ latestVersion: "1.5.0" });
        expect(await cloud.check()).toMatchObject({ usable: true, updateUrl: RELEASES_URL });

        answers.status = status({ latestVersion: "1.5.0", minimumVersion: "1.2.0" });
        expect(await cloud.check()).toMatchObject({ usable: false, updateUrl: RELEASES_URL });

        // Updated, with no internet yet.
        expect(await make({ version: "1.5.0" }).status()).toMatchObject({
            usable: true,
            updateUrl: null,
        });
    });

    test("activating again clears a revocation", async () => {
        const { cloud, answers } = await activated();
        answers.status = status({ status: "revoked" });
        await cloud.check();
        answers.status = status();
        expect((await cloud.activate("ABCD2345")).usable).toBe(true);
    });

    test("an activated laptop the cloud hasn't answered about isn't usable yet", async () => {
        const { cloud, answers } = setup();
        answers.status = new Error("offline");
        expect(await cloud.activate("ABCD2345")).toMatchObject({
            activated: true,
            usable: false,
        });
    });
});

describe("a slow check overtaken by a new activation", () => {
    test("its late answer is not applied to the new credential", async () => {
        const settings = memorySettings();
        const old = `lqd_${"o".repeat(43)}`;
        settings.set("cloudUrl", "https://quiz.example.com");
        settings.set("deviceCredential", old);
        const late = Promise.withResolvers<Response>();
        const cloud = createCloud({
            settings,
            cloudUrl: "https://quiz.example.com",
            version: "1.0.0",
            profile: () => profile,
            fingerprint: () => profile.fingerprint,
            fetch: async (url, init) => {
                if (!url.endsWith("/status")) return Response.json(accepted);
                const sent = (init.headers as Record<string, string>).Authorization;
                return sent === `Bearer ${old}` ? late.promise : Response.json(status());
            },
        });

        const first = cloud.check();
        const activation = cloud.activate("ABCD2345");
        await Bun.sleep(0);
        late.resolve(Response.json(status({ status: "revoked" })));
        await first;

        expect(await activation).toMatchObject({ usable: true, problems: [] });
        expect((await cloud.status()).usable).toBe(true);
    });
});

describe("reading from the cloud", () => {
    test("checks first, sends the device headers, and reads the data", async () => {
        const { cloud, answers, requests } = setup();
        await cloud.activate("ABCD2345");
        requests.length = 0;
        answers.activate = { ok: true, data: { n: 1 } };

        const reply = await cloud.read("/api/console/exercises", z.object({ n: z.number() }));

        expect(reply).toEqual({ ok: true, data: { n: 1 } });
        expect(requests.map((r) => new URL(r.url).pathname)).toEqual([
            "/api/console/status",
            "/api/console/exercises",
        ]);
        expect(requests[1]?.init.headers).toMatchObject({
            Authorization: `Bearer ${credential}`,
        });
    });

    test("a revoked or unactivated laptop asks for nothing more", async () => {
        const { cloud, answers, requests } = setup();
        expect((await cloud.read("/api/console/exercises", z.unknown())).ok).toBe(false);
        expect(requests).toEqual([]);

        await cloud.activate("ABCD2345");
        requests.length = 0;
        answers.status = status({ status: "revoked" });
        expect((await cloud.read("/api/console/exercises", z.unknown())).ok).toBe(false);
        expect(requests).toHaveLength(1);
    });
});
