// GET /api/console/exercises/{id}/package: the download (spec §5.3).
import { z } from "zod";
import { refuse, send } from "@/lib/api";
import { buildPackage, type Sign } from "@/lib/exercise-package";
import { refusalFor } from "@/lib/laptop";
import { createServiceClient } from "@/lib/supabase/service";

const LINK_SECONDS = 10 * 60;

const notReady = () => refuse(404, "not_available", "That exercise isn't marked ready.");

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
    try {
        const refusal = await refusalFor(request);
        if (refusal) return refusal;

        const id = z.guid().safeParse((await params).id);
        if (!id.success) return send(notReady());

        const supabase = createServiceClient();
        // One query, so the version always matches the questions.
        const exercise = await supabase
            .from("exercise")
            .select(
                "id, title, exercise_date, lesson_no, lesson_topic, bible_passage, memory_verse, group_min, group_max, package_version, question(id, type, category, prompt, options, correct_index, time_limit_s, bible_ref, image_path, position, created_at)",
            )
            .eq("id", id.data)
            .eq("status", "ready")
            .eq("question.status", "approved")
            .maybeSingle();
        if (exercise.error) throw new Error(exercise.error.message);
        if (!exercise.data) return send(notReady());

        const branding = await supabase
            .from("branding")
            .select("church_name, logo_path, logo_wide_path")
            .maybeSingle();
        if (branding.error) throw new Error(branding.error.message);

        const sign: Sign = async (bucket, path) => {
            const { data, error } = await supabase.storage
                .from(bucket)
                .createSignedUrl(path, LINK_SECONDS);
            if (error) console.error(`No link for a file in ${bucket}:`, error.message);
            return data?.signedUrl ?? null;
        };
        const data = await buildPackage(exercise.data, branding.data, sign);
        return send({ status: 200, body: { ok: true, data } });
    } catch (error) {
        console.error("A download failed:", error);
        return send(refuse(500, "server_error", "The cloud couldn't prepare that exercise."));
    }
}
