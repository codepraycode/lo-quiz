// POST /api/console/sessions/{id}/heartbeat (spec §5).
import { refuse, send } from "@/lib/api";
import { authenticateDevice } from "@/lib/device-auth";
import { findDevice } from "@/lib/find-device";
import { receiveHeartbeat } from "@/lib/live-sessions";
import { liveStore } from "@/lib/live-store";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
    try {
        const caller = await authenticateDevice(request.headers, findDevice);
        if (!caller.ok) return send(caller.answer);
        if (caller.device.status !== "active") {
            return send(refuse(403, "device_revoked", "An admin has revoked this laptop."));
        }
        const { id } = await params;
        const input: unknown = await request.json().catch(() => null);
        return send(await receiveHeartbeat(id, input, caller.device.id, liveStore));
    } catch (error) {
        console.error("Taking in a heartbeat failed:", error);
        return send(refuse(500, "server_error", "The cloud had a problem."));
    }
}
