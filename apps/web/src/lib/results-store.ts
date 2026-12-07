// Writes a checked record with the secret key. Server code only.
import { z } from "zod";
import type { Json } from "./database.types";
import type { Store } from "./results";
import { createServiceClient } from "./supabase/service";

const stored = z.enum(["received", "unknown_exercise", "unknown_question", "wrong_exercise"]);

export const storeIn =
    (source: "console" | "file"): Store =>
    async (rows) => {
        const { data, error } = await createServiceClient().rpc("receive_results", {
            ...(rows as unknown as Record<keyof typeof rows, Json>),
            p_source: source,
        });
        // The message only: an error's details can quote a row, with its phone number.
        if (error) throw new Error(`${error.code}: ${error.message}`);
        return stored.parse(data);
    };
