// One student's transcript, as a PDF.
import { z } from "zod";
import { requireAdmin } from "@/lib/admin";
import { download, loadGame, missing } from "@/lib/session-results";
import { fileName, individualTranscript } from "@/lib/transcript";
import { individualPdf } from "@/lib/transcript-pdf";

export async function GET(
    _: Request,
    {
        params,
    }: RouteContext<"/admin/exercises/[id]/results/[sessionId]/transcript/[participantId]">,
) {
    await requireAdmin();
    const { id, sessionId, participantId } = await params;
    const game = await loadGame(id, sessionId);
    const who = z.guid().safeParse(participantId);
    if (!game || !who.success) return missing();

    const { record, exercise, churchName } = game;
    const transcript = individualTranscript(record, exercise, churchName, who.data);
    if (!transcript) return missing();

    return download(
        new Uint8Array(await individualPdf(transcript)),
        "application/pdf",
        fileName(exercise, "pdf", transcript.name),
    );
}
