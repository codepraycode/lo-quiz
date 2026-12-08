import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin";

/**
 * Any other address under /admin. Without this, a mistyped one would get the public "not found"
 * page, outside the admin frame. A visitor who is not signed in is sent to sign in first.
 */
export default async function MissingPage() {
    await requireAdmin();
    notFound();
}
