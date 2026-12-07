import { describe, expect, test } from "bun:test";
import { z } from "zod";
import {
    activateRequestSchema,
    apiResponseSchema,
    credentialSchema,
    heartbeatRequestSchema,
    resultsRecordSchema,
} from "../console-api";
import { sessionSettingsSchema } from "../settings";

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, "0")}`;

const profile = {
    deviceName: "hall-laptop",
    os: "linux",
    osName: "Ubuntu 26.04",
    osVersion: "26.04",
    arch: "x64",
    cpuModel: "i5",
    cpuCores: 8,
    totalMemoryBytes: 8_000_000_000,
    freeDiskBytes: 5_000_000_000,
    consoleVersion: "1.0.0",
    fingerprint: "a".repeat(64),
};

const record = {
    sessionId: id(1),
    exerciseId: id(2),
    consoleVersion: "1.0.0",
    deviceId: id(5),
    startedAt: 1,
    endedAt: 2,
    settings: sessionSettingsSchema().parse({}),
    questions: [
        {
            index: 0,
            question: {
                id: id(3),
                type: "true_false",
                category: "general",
                prompt: "Sky?",
                options: ["True", "False"],
                correctIndex: 0,
            },
            skipped: false,
            eligible: { [id(4)]: 0 },
        },
    ],
    groups: [{ id: 0, name: "Group A" }],
    participants: [
        { id: id(4), fullName: "Ada Obi", phone: "+2348030000000", group: 0, removed: false },
    ],
    answers: [{ participantId: id(4), questionIndex: 0, option: 0, receivedAt: 2 }],
    groupResults: [{ groupIndex: 0, perQuestion: [1], total: 1, position: 1 }],
};

describe("laptop API", () => {
    test("activation tidies the typed code and checks the profile", () => {
        const parsed = activateRequestSchema.parse({ code: "abcd-2345", deviceProfile: profile });
        expect(parsed.code).toBe("ABCD2345");
        const raw = { ...profile, fingerprint: "the-machine-id" };
        expect(
            activateRequestSchema.safeParse({ code: "ABCD2345", deviceProfile: raw }).success,
        ).toBe(false);
    });

    test("a credential is lqd_ and 32 random bytes", () => {
        const bytes = Buffer.alloc(32, 7).toString("base64url");
        expect(credentialSchema.safeParse(`lqd_${bytes}`).success).toBe(true);
        expect(credentialSchema.safeParse(bytes).success).toBe(false);
    });

    test("a response is data or a refusal, and unknown refusals still read", () => {
        const schema = apiResponseSchema(z.object({ n: z.number() }));
        expect(schema.safeParse({ ok: true, data: { n: 1 } }).success).toBe(true);
        const refusal = { ok: false, code: "something_new", message: "No." };
        expect(schema.safeParse(refusal).success).toBe(true);
        expect(schema.safeParse({ ok: true }).success).toBe(false);
    });

    test("the join links in a heartbeat are web addresses", () => {
        const beat = {
            phase: "lobby",
            wifiName: "Hall",
            localUrl: "http://192.168.1.10:4747",
            lobbyOpen: true,
            registered: 0,
            groups: [],
        };
        expect(heartbeatRequestSchema.safeParse(beat).success).toBe(true);
        // The join page turns these into links.
        const script = { ...beat, localUrl: "javascript:alert(1)" };
        expect(heartbeatRequestSchema.safeParse(script).success).toBe(false);
        const plain = { ...beat, onlineUrl: "http://example.com" };
        expect(heartbeatRequestSchema.safeParse(plain).success).toBe(false);
    });

    test("a results record", () => {
        expect(resultsRecordSchema.safeParse(record).success).toBe(true);
        const [participant] = record.participants;
        const local = { ...record, participants: [{ ...participant, phone: "08030000000" }] };
        expect(resultsRecordSchema.safeParse(local).success).toBe(false);
    });
});
