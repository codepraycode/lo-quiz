// The general transcript download: ?format=pdf (the default) or csv.
import { z } from "zod";
import { requireAdmin } from "@/lib/admin";
import { getChurchName } from "@/lib/church";
import { getExerciseDetails, getResults } from "@/lib/session-results";
import { createClient } from "@/lib/supabase/server";
import { fileName, generalTranscript, transcriptCsv } from "@/lib/transcript";
import { transcriptPdf } from "@/lib/transcript-pdf";

const paramsSchema = z.object({ id: z.guid(), sessionId: z.guid() });
const missing = () => new Response("Not found", { status: 404 });

export async function GET(
    request: Request,
    { params }: RouteContext<"/admin/exercises/[id]/results/[sessionId]/transcript">,
) {
    await requireAdmin();
    const ids = paramsSchema.safeParse(await params);
    if (!ids.success) return missing();

    const supabase = await createClient();
    const [exercise, results, churchName] = await Promise.all([
        getExerciseDetails(supabase, ids.data.id),
        getResults(supabase, ids.data.id),
        getChurchName(supabase),
    ]);
    const record = results.find((r) => r.sessionId === ids.data.sessionId);
    if (!exercise || !record) return missing();

    const transcript = generalTranscript(record, exercise, churchName);
    const csv = new URL(request.url).searchParams.get("format") === "csv";
    const body = csv ? transcriptCsv(transcript) : new Uint8Array(await transcriptPdf(transcript));
    return new Response(body, {
        headers: {
            "Content-Type": csv ? "text/csv; charset=utf-8" : "application/pdf",
            "Content-Disposition": `attachment; filename="${fileName(exercise, csv ? "csv" : "pdf")}"`,
            // Names and phone numbers: no cache keeps a copy.
            "Cache-Control": "private, no-store",
        },
    });
}
