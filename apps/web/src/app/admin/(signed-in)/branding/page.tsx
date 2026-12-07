import { requireAdmin } from "@/lib/admin";
import { getChurchName } from "@/lib/church";
import { createClient } from "@/lib/supabase/server";
import { ChurchForm } from "./ChurchForm";

export default async function BrandingPage() {
    await requireAdmin();
    const name = await getChurchName(await createClient());

    return (
        <>
            <h1 className="font-display text-2xl font-bold">Church</h1>
            <p className="mt-2 opacity-70">
                The name shows on the TV while people join. It is needed before an exercise can be
                marked ready.
            </p>
            <ChurchForm name={name ?? ""} />
        </>
    );
}
