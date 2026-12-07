// What every laptop API route answers with (spec §5).
import type { ApiErrorCode } from "@lo-quiz/shared";

export type Answer<Data = never> = {
    status: number;
    body:
        | { ok: true; data: Data }
        | { ok: false; code: ApiErrorCode; message: string; reasons?: string[] };
};

export const refuse = (
    status: number,
    code: ApiErrorCode,
    message: string,
    reasons?: string[],
): Answer => ({ status, body: { ok: false, code, message, ...(reasons && { reasons }) } });

export const send = ({ status, body }: Answer<unknown>) => Response.json(body, { status });
