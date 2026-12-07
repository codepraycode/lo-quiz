import { requireAdmin } from "@/lib/admin";
import { getChurchName } from "@/lib/church";
import { createClient } from "@/lib/supabase/server";
import { ChurchForm } from "./ChurchForm";

export default async function BrandingPage() {
    await requireAdmin();
    const name = await getChurchName(await createClient());

    return (
        <div className="max-w-2xl">
            <h1 className="font-display text-3xl font-bold tracking-tight">Church</h1>
            <p className="mt-2 text-mist">
                The name shows on the TV while people join. It is needed before an exercise can be
                marked ready.
            </p>
            <ChurchForm name={name ?? ""} />
        </div>
    );
}
