import { activate } from "@/lib/activation";
import { refuse, send } from "@/lib/api";
import { createServiceClient } from "@/lib/supabase/service";

// A real request is under 2 KB.
const MAX_BODY = 10_000;

export async function POST(request: Request) {
    try {
        const text = await request.text();
        let input: unknown = null;
        try {
            if (text.length <= MAX_BODY) input = JSON.parse(text);
        } catch {
            // Left as null: refused below like any other bad request.
        }

        const answer = await activate(
            input,
            async (device) => {
                const { data, error } = await createServiceClient().rpc("activate_device", {
                    p_code_hash: device.codeHash,
                    p_name: device.name,
                    p_profile: device.profile,
                    p_fingerprint_hash: device.fingerprint,
                    p_credential_hash: device.credentialHash,
                    p_console_version: device.profile.consoleVersion,
                });
                if (error) throw new Error(error.message);
                return data;
            },
            async (fingerprint) => {
                const { data, error } = await createServiceClient()
                    .from("device")
                    .select("id")
                    .eq("fingerprint_hash", fingerprint)
                    .eq("status", "revoked")
                    .limit(1);
                if (error) throw new Error(error.message);
                return data.length > 0;
            },
        );
        return send(answer);
    } catch (error) {
        // The details stay in the server's log.
        console.error("Activation failed:", error);
        return send(refuse(500, "server_error", "The cloud had a problem."));
    }
}
