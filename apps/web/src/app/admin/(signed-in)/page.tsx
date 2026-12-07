import { requireAdmin } from "@/lib/admin";

export default async function AdminPage() {
    await requireAdmin();

    return (
        <>
            <h1 className="font-display text-2xl font-bold">Exercises</h1>
            <p className="mt-2 opacity-70">Creating and editing exercises is being built next.</p>
        </>
    );
}
