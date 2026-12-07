// The check every admin page and server action makes. `proxy.ts` only turns visitors away
// early; this is what protects the data, with row level security behind it.
import { redirect } from "next/navigation";
import { cache } from "react";
import { LOGIN_PATH } from "./access";
import { createClient } from "./supabase/server";

export type Admin = { id: string; name: string };

/** The signed-in admin, or null. Asked once per request. */
export const getAdmin = cache(async (): Promise<Admin | null> => {
    const supabase = await createClient();
    // `getUser` asks Supabase, so a deleted or banned user is refused at once.
    const { data } = await supabase.auth.getUser();
    if (!data.user) return null;

    const { data: profile } = await supabase
        .from("admin_profile")
        .select("name")
        .eq("user_id", data.user.id)
        .maybeSingle();
    return profile ? { id: data.user.id, name: profile.name } : null;
});

export async function requireAdmin(): Promise<Admin> {
    return (await getAdmin()) ?? redirect(LOGIN_PATH);
}
