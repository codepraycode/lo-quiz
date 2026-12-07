// The general transcript download: ?format=pdf (the default) or csv.
import { requireAdmin } from "@/lib/admin";
import { download, loadGame, missing } from "@/lib/session-results";
import { fileName, generalTranscript, transcriptCsv } from "@/lib/transcript";
import { transcriptPdf } from "@/lib/transcript-pdf";

export async function GET(
    request: Request,
    { params }: RouteContext<"/admin/exercises/[id]/results/[sessionId]/transcript">,
) {
    await requireAdmin();
    const { id, sessionId } = await params;
    const game = await loadGame(id, sessionId);
    if (!game) return missing();

    const { record, exercise, churchName } = game;
    const transcript = generalTranscript(record, exercise, churchName);
    if (new URL(request.url).searchParams.get("format") === "csv") {
        const name = fileName(exercise, "csv");
        return download(transcriptCsv(transcript), "text/csv; charset=utf-8", name);
    }
    return download(
        new Uint8Array(await transcriptPdf(transcript)),
        "application/pdf",
        fileName(exercise, "pdf"),
    );
}
