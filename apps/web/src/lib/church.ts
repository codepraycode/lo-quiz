import { churchNameSchema } from "@lo-quiz/shared";
import type { createClient } from "./supabase/server";

/** The saved church name, or null if an admin still has to set it. */
export async function getChurchName(
    supabase: Awaited<ReturnType<typeof createClient>>,
): Promise<string | null> {
    const { data, error } = await supabase.from("branding").select("church_name").maybeSingle();
    if (error) throw new Error(`Couldn't load the church name: ${error.message}`);
    const name = churchNameSchema.safeParse(data?.church_name);
    return name.success ? name.data : null;
}
