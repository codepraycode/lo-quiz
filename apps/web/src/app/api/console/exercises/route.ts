// GET /api/console/exercises: those marked ready (spec §5).
import { refuse, send } from "@/lib/api";
import { refusalFor } from "@/lib/laptop";
import { createServiceClient } from "@/lib/supabase/service";

export async function GET(request: Request) {
    try {
        const refusal = await refusalFor(request);
        if (refusal) return refusal;

        const { data, error } = await createServiceClient()
            .from("exercise")
            .select("id, title, exercise_date, package_version, question(id)")
            .eq("status", "ready")
            .eq("question.status", "approved")
            .order("exercise_date", { ascending: false });
        if (error) throw new Error(error.message);

        return send({
            status: 200,
            body: {
                ok: true,
                data: data.map((exercise) => ({
                    id: exercise.id,
                    title: exercise.title,
                    date: exercise.exercise_date,
                    questionCount: exercise.question.length,
                    packageVersion: exercise.package_version,
                })),
            },
        });
    } catch (error) {
        console.error("Listing exercises failed:", error);
        return send(refuse(500, "server_error", "The cloud had a problem."));
    }
}
