"use server";

import { churchNameSchema } from "@lo-quiz/shared";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin";
import { createClient } from "@/lib/supabase/server";

export type ChurchFormState = { name: string; problem: string | null; saved: boolean };

export async function saveChurchName(
    _previous: ChurchFormState,
    form: FormData,
): Promise<ChurchFormState> {
    await requireAdmin();
    const typed = String(form.get("churchName") ?? "");
    const parsed = churchNameSchema.safeParse(typed);
    if (!parsed.success) {
        const problem = parsed.error.issues[0]?.message ?? "Check the name.";
        return { name: typed, problem, saved: false };
    }

    const supabase = await createClient();
    // There is only ever one row.
    const { error } = await supabase.from("branding").upsert({ id: 1, church_name: parsed.data });
    if (error) {
        console.error("Saving the church name failed:", error.message);
        const problem = "Couldn't save. Check your connection and try again.";
        return { name: typed, problem, saved: false };
    }

    // The name decides what other admin pages offer.
    revalidatePath("/admin", "layout");
    return { name: parsed.data, problem: null, saved: true };
}
