import { describe, expect, test } from "bun:test";
import { hostMessages, playerMessages, preflightReplySchema, replySchema } from "../messages";
import { tvStateSchema } from "../screen-states";

describe("messages from screens", () => {
    test("accepts what a phone sends", () => {
        const register = playerMessages["player:register"];
        expect(register.safeParse({ fullName: "Ada Obi", phone: "08030000001" }).success).toBe(
            true,
        );
        expect(register.safeParse({ fullName: "Ada Obi" }).success).toBe(false);
        expect(register.safeParse({ fullName: "a".repeat(201), phone: "1" }).success).toBe(false);
    });

    test.each([{ questionIndex: -1, option: 0 }, { questionIndex: 0, option: 1.5 }, null])(
        "refuses the answer %p",
        (payload) => {
            expect(playerMessages["answer:submit"].safeParse(payload).success).toBe(false);
        },
    );

    test("a host button needs no payload", () => {
        expect(hostMessages["host:start"].safeParse(undefined).success).toBe(true);
        expect(hostMessages["host:start"].safeParse({}).success).toBe(true);
    });

    test("a reply is ok, or a known error code", () => {
        expect(replySchema.safeParse({ ok: true }).success).toBe(true);
        expect(replySchema.safeParse({ ok: false, code: "late" }).success).toBe(true);
        expect(replySchema.safeParse({ ok: false, code: "oops" }).success).toBe(false);
    });
});

describe("the pre-flight reply", () => {
    test("carries a list of plain sentences, which may be empty", () => {
        expect(hostMessages["host:preflight"].safeParse({}).success).toBe(true);
        expect(preflightReplySchema.safeParse({ ok: true, warnings: [] }).success).toBe(true);
        expect(preflightReplySchema.safeParse({ ok: true, warnings: ["Low disk."] }).success).toBe(
            true,
        );
        expect(preflightReplySchema.safeParse({ ok: true }).success).toBe(false);
        expect(preflightReplySchema.safeParse({ ok: true, warnings: [3] }).success).toBe(false);
    });
});

describe("screen states", () => {
    test("an unlisted field is refused", () => {
        expect(tvStateSchema.safeParse({ screen: "waiting" }).success).toBe(true);
        expect(tvStateSchema.safeParse({ screen: "waiting", participants: [] }).success).toBe(
            false,
        );
    });
});
