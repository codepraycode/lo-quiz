import { describe, expect, test } from "bun:test";
import { activateResponseSchema, apiResponseSchema } from "@lo-quiz/shared";
import { activate, type NewDevice } from "../activation";
import { hashActivationCode } from "../activation-code";
import { hashCredential } from "../credential";

const GB = 1024 ** 3;
const profile = {
    deviceName: "hall-laptop",
    os: "linux",
    osName: "Ubuntu 26.04",
    osVersion: "26.04",
    arch: "x64",
    cpuModel: "i5",
    cpuCores: 8,
    totalMemoryBytes: 8 * GB,
    freeDiskBytes: 20 * GB,
    consoleVersion: "1.0.0",
    fingerprint: "a".repeat(64),
};

function cloud(deviceId: string | null = "00000000-0000-0000-0000-000000000001") {
    const registered: NewDevice[] = [];
    return {
        registered,
        register: async (device: NewDevice) => {
            registered.push(device);
            return deviceId;
        },
    };
}

describe("activation", () => {
    test("gives a credential, and stores only hashes", async () => {
        const { register, registered } = cloud();
        const answer = await activate({ code: "abcd-2345", deviceProfile: profile }, register);

        const reply = apiResponseSchema(activateResponseSchema).parse(answer.body);
        if (!reply.ok) throw new Error("refused");
        const [device] = registered;
        expect(device?.codeHash).toBe(hashActivationCode("ABCD2345"));
        expect(device?.credentialHash).toBe(hashCredential(reply.data.credential));
        expect(JSON.stringify(device)).not.toContain(reply.data.credential);
        expect(device?.profile).not.toHaveProperty("fingerprint");
        expect(device?.fingerprint).toBe(profile.fingerprint);
    });

    test("refuses a weak laptop with reasons, without using up the code", async () => {
        const { register, registered } = cloud();
        const weak = { ...profile, cpuCores: 1, totalMemoryBytes: 2 * GB };
        const answer = await activate({ code: "ABCD2345", deviceProfile: weak }, register);

        expect(answer.body).toMatchObject({ ok: false, code: "ineligible" });
        expect(answer.body.ok === false && answer.body.reasons).toHaveLength(2);
        expect(registered).toEqual([]);
    });

    test("a used or expired code", async () => {
        const answer = await activate(
            { code: "ABCD2345", deviceProfile: profile },
            cloud(null).register,
        );
        expect(answer).toMatchObject({ status: 403, body: { code: "invalid_code" } });
    });

    test("what can't be a code never reaches the database", async () => {
        const { register, registered } = cloud();
        const badCode = await activate({ code: "O0O0", deviceProfile: profile }, register);
        expect(badCode.body).toMatchObject({ code: "invalid_code" });
        for (const input of [null, "x", {}, { code: "ABCD2345", deviceProfile: {} }]) {
            expect((await activate(input, register)).body).toMatchObject({
                code: "invalid_payload",
            });
        }
        expect(registered).toEqual([]);
    });

    test("never activates a computer that was revoked, and keeps the code", async () => {
        const { register, registered } = cloud();
        const answer = await activate(
            { code: "ABCD2345", deviceProfile: profile },
            register,
            async (fingerprint) => fingerprint === profile.fingerprint,
        );
        expect(answer.status).toBe(403);
        expect(answer.body).toMatchObject({ ok: false, code: "device_revoked" });
        expect(registered).toHaveLength(0);
    });
});
