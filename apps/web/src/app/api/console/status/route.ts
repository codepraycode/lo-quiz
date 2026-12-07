import { refuse, send } from "@/lib/api";
import { CONSOLE_VERSIONS } from "@/lib/console-versions";
import { authenticateDevice } from "@/lib/device-auth";
import { findDevice } from "@/lib/find-device";
import { createServiceClient } from "@/lib/supabase/service";

export async function GET(request: Request) {
    try {
        const caller = await authenticateDevice(request.headers, findDevice);
        if (!caller.ok) return send(caller.answer);

        const { error } = await createServiceClient()
            .from("device")
            .update({
                last_seen_at: new Date().toISOString(),
                console_version: caller.consoleVersion,
            })
            .eq("id", caller.device.id);
        // Not worth refusing the laptop over.
        if (error) console.error("Noting a device's visit failed:", error.message);

        return send({
            status: 200,
            body: {
                ok: true,
                data: {
                    status: caller.device.status,
                    latestVersion: CONSOLE_VERSIONS.latest,
                    minimumVersion: CONSOLE_VERSIONS.minimum,
                    serverTime: Date.now(),
                },
            },
        });
    } catch (error) {
        console.error("The status check failed:", error);
        return send(refuse(500, "server_error", "The cloud had a problem."));
    }
}
