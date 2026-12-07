// POST /api/console/sessions/{id}/results (spec §5.4).
import { refuse, send } from "@/lib/api";
import { authenticateDevice } from "@/lib/device-auth";
import { findDevice } from "@/lib/find-device";
import { checkRecord, storeResults } from "@/lib/results";
import { storeIn } from "@/lib/results-store";

// A full hall's game is well under this, and Vercel allows no more than 4.5 MB.
const MAX_BYTES = 4 * 1024 * 1024;

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
    try {
        // No version rule here: an old console must still be able to hand over a game.
        const caller = await authenticateDevice(request.headers, findDevice);
        if (!caller.ok) return send(caller.answer);
        if (caller.device.status !== "active") {
            return send(refuse(403, "device_revoked", "An admin has revoked this laptop."));
        }

        const text = await request.text();
        let input: unknown;
        try {
            input = text.length > MAX_BYTES ? null : JSON.parse(text);
        } catch {
            input = null;
        }
        const checked = checkRecord(input);
        if (!checked.ok) return send(checked.answer);
        if (checked.record.sessionId !== (await params).id) {
            return send(refuse(400, "invalid_payload", "That is another session's record."));
        }

        return send(await storeResults(checked.record, caller.device.id, storeIn("console")));
    } catch (error) {
        console.error("Taking in results failed:", error);
        return send(refuse(500, "server_error", "The cloud had a problem."));
    }
}
