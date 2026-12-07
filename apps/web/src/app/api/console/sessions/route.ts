// POST /api/console/sessions (spec §5): a lobby has opened.
import { refuse, send } from "@/lib/api";
import { authenticateDevice } from "@/lib/device-auth";
import { findDevice } from "@/lib/find-device";
import { openSession } from "@/lib/live-sessions";
import { liveStore } from "@/lib/live-store";

export async function POST(request: Request) {
    try {
        const caller = await authenticateDevice(request.headers, findDevice);
        if (!caller.ok) return send(caller.answer);
        if (caller.device.status !== "active") {
            return send(refuse(403, "device_revoked", "An admin has revoked this laptop."));
        }
        const input: unknown = await request.json().catch(() => null);
        return send(await openSession(input, caller.device.id, liveStore));
    } catch (error) {
        console.error("Opening a session failed:", error);
        return send(refuse(500, "server_error", "The cloud had a problem."));
    }
}
