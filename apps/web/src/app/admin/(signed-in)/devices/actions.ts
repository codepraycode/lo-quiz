"use server";

import { ACTIVATION_CODE_TTL_MS } from "@lo-quiz/shared";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { generateActivationCode, hashActivationCode } from "@/lib/activation-code";
import { requireAdmin } from "@/lib/admin";
import { createClient } from "@/lib/supabase/server";

const NOT_SAVED = "Couldn't save. Check your connection and try again.";

export type NewCode = { code: string; expiresAt: number } | { problem: string };

/** The code is returned once, to be read out. Only its hash is stored. */
export async function createActivationCode(): Promise<NewCode> {
    const admin = await requireAdmin();
    const code = generateActivationCode();
    const expiresAt = Date.now() + ACTIVATION_CODE_TTL_MS;

    const supabase = await createClient();
    const { error } = await supabase.from("activation_code").insert({
        code_hash: hashActivationCode(code),
        expires_at: new Date(expiresAt).toISOString(),
        created_by: admin.id,
    });
    if (error) {
        console.error("Making an activation code failed:", error.message);
        return { problem: NOT_SAVED };
    }
    return { code, expiresAt };
}

/** Can't be undone: that computer can never be activated again. */
export async function revokeDevice(deviceId: string): Promise<string | null> {
    await requireAdmin();
    const id = z.guid().parse(deviceId);

    const supabase = await createClient();
    const { error } = await supabase.from("device").update({ status: "revoked" }).eq("id", id);
    if (error) {
        console.error("Revoking a device failed:", error.message);
        return NOT_SAVED;
    }
    revalidatePath("/admin/devices");
    return null;
}
