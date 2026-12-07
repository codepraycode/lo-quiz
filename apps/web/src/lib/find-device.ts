// Looks a device up for the laptop API, with the secret key. Server code only.
import type { FindDevice } from "./device-auth";
import { createServiceClient } from "./supabase/service";

export const findDevice: FindDevice = async (credentialHash) => {
    const { data, error } = await createServiceClient()
        .from("device")
        .select("id, fingerprint_hash, status")
        .eq("credential_hash", credentialHash)
        .maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) return null;
    return {
        id: data.id,
        fingerprint: data.fingerprint_hash,
        // Anything that isn't plainly active is treated as revoked.
        status: data.status === "active" ? "active" : "revoked",
    };
};
