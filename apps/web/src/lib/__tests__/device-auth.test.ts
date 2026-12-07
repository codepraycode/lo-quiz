import { describe, expect, test } from "bun:test";
import { versionStanding } from "@lo-quiz/shared";
import { CONSOLE_VERSIONS } from "../console-versions";
import { hashCredential, newCredential } from "../credential";
import { authenticateDevice, authoriseDevice, type StoredDevice } from "../device-auth";

const credential = newCredential();
const stored: StoredDevice = { id: "d1", fingerprint: "f".repeat(64), status: "active" };
const find = async (hash: string) => (hash === hashCredential(credential) ? stored : null);

const headers = (changes: Record<string, string> = {}) =>
    new Headers({
        Authorization: `Bearer ${credential}`,
        "X-LoQuiz-Fingerprint": stored.fingerprint,
        "X-LoQuiz-Version": "1.0.0",
        ...changes,
    });

const code = async (given: Headers) => {
    const result = await authenticateDevice(given, find);
    return result.ok ? "ok" : result.answer.body.ok === false && result.answer.body.code;
};

describe("device authentication", () => {
    test("the right credential from the right computer", async () => {
        expect(await authenticateDevice(headers(), find)).toEqual({
            ok: true,
            device: stored,
            consoleVersion: "1.0.0",
        });
    });

    test("a missing, odd or unknown credential", async () => {
        expect(await code(new Headers())).toBe("unauthorized");
        expect(await code(headers({ Authorization: "Bearer nope" }))).toBe("unauthorized");
        expect(await code(headers({ Authorization: credential }))).toBe("unauthorized");
        const other = `Bearer ${newCredential()}`;
        expect(await code(headers({ Authorization: other }))).toBe("unauthorized");
    });

    test("the right credential on another computer", async () => {
        expect(await code(headers({ "X-LoQuiz-Fingerprint": "0".repeat(64) }))).toBe(
            "device_mismatch",
        );
    });

    test("a missing version", async () => {
        const given = headers();
        given.delete("X-LoQuiz-Version");
        expect(await code(given)).toBe("invalid_payload");
    });
});

describe("what only a laptop in good standing may ask for", () => {
    const versions = { latest: "2.0.0", minimum: "1.0.0" };
    const codeFor = async (device: StoredDevice, given = headers()) => {
        const result = await authoriseDevice(given, async () => device, versions);
        return result.ok ? "ok" : result.answer.body.ok === false && result.answer.body.code;
    };

    test("active and recent enough", async () => {
        expect(await codeFor(stored)).toBe("ok");
    });

    test("revoked, or too old", async () => {
        expect(await codeFor({ ...stored, status: "revoked" })).toBe("device_revoked");
        const old = headers({ "X-LoQuiz-Version": "0.9.0" });
        expect(await codeFor(stored, old)).toBe("update_required");
    });
});

describe("the versions the cloud reports", () => {
    test("the latest console isn't below the minimum", () => {
        expect(versionStanding(CONSOLE_VERSIONS.latest, CONSOLE_VERSIONS)).toBe("current");
    });
});
