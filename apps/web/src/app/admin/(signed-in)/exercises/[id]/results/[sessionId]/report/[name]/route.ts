// One report as a CSV download.
import { requireAdmin } from "@/lib/admin";
import { gameReport, REPORTS, reportCsv, reportFileName } from "@/lib/report";
import { download, loadGame, missing } from "@/lib/session-results";

export async function GET(
    _: Request,
    { params }: RouteContext<"/admin/exercises/[id]/results/[sessionId]/report/[name]">,
) {
    await requireAdmin();
    const { id, sessionId, name } = await params;
    const report = REPORTS.find((known) => known === name);
    const game = await loadGame(id, sessionId);
    if (!game || !report) return missing();

    const { record, exercise, churchName } = game;
    return download(
        reportCsv(gameReport(record, exercise, churchName), report),
        "text/csv; charset=utf-8",
        reportFileName(exercise, report),
    );
}
