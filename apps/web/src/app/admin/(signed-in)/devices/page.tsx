import { CARD } from "@lo-quiz/ui";
import type { Metadata } from "next";
import { OsLogo } from "@/components/OsLogo";
import { requireAdmin } from "@/lib/admin";
import { deviceDetails, systemOfProfile } from "@/lib/devices";
import { createClient } from "@/lib/supabase/server";
import { revokeDevice } from "./actions";
import { NewCodePanel } from "./NewCodePanel";
import { RevokeButton } from "./RevokeButton";

export const metadata: Metadata = { title: "Devices" };

export default async function DevicesPage() {
    await requireAdmin();
    const supabase = await createClient();
    const { data: devices, error } = await supabase
        .from("device")
        .select(
            "id, name, profile, status, console_version, last_seen_at, created_at, fingerprint_hash",
        )
        .order("created_at", { ascending: false });
    if (error) throw new Error(`Couldn't load the devices: ${error.message}`);

    return (
        <div className="space-y-6">
            <h1 className="font-display text-3xl font-bold tracking-tight">Devices</h1>
            <ul className="grid items-start gap-4 sm:grid-cols-2 xl:grid-cols-3">
                <li className={`${CARD} space-y-3 border-dashed p-5`}>
                    <h2 className="font-display text-xl font-bold">Add a laptop</h2>
                    <NewCodePanel />
                </li>
                {devices.map((device) => {
                    const revoked = device.status !== "active";
                    return (
                        <li
                            key={device.id}
                            className={`${CARD} space-y-4 border-t-4 p-5 ${
                                revoked ? "border-t-ember bg-sand/60" : "border-t-leaf"
                            }`}
                        >
                            <div className="flex items-center gap-4">
                                <OsLogo
                                    system={systemOfProfile(device.profile)}
                                    className={`h-14 w-14 shrink-0 ${revoked ? "opacity-40 grayscale" : ""}`}
                                />
                                <div className="min-w-0">
                                    <h2 className="break-words font-display text-xl font-bold">
                                        {device.name}
                                    </h2>
                                    <p
                                        className={`text-sm font-bold ${revoked ? "text-emberink" : "text-leafink"}`}
                                    >
                                        {revoked ? "Revoked for good" : "Active"}
                                    </p>
                                </div>
                            </div>
                            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
                                {deviceDetails(device.profile, device).map(({ label, value }) => (
                                    <div key={label} className="contents">
                                        <dt className="text-mist">{label}</dt>
                                        <dd className="break-words font-medium">{value}</dd>
                                    </div>
                                ))}
                            </dl>
                            {!revoked && (
                                <RevokeButton
                                    name={device.name}
                                    revoke={revokeDevice.bind(null, device.id)}
                                />
                            )}
                        </li>
                    );
                })}
            </ul>
        </div>
    );
}
