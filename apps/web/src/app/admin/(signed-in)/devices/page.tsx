import { button, Collapsible } from "@lo-quiz/ui";
import type { Metadata } from "next";
import { requireAdmin } from "@/lib/admin";
import { describeProfile, showTime } from "@/lib/devices";
import { createClient } from "@/lib/supabase/server";
import { renameDevice, revokeDevice } from "./actions";
import { NewCodePanel } from "./NewCodePanel";
import { RevokeButton } from "./RevokeButton";

export const metadata: Metadata = { title: "Devices · Lo! Quiz" };

export default async function DevicesPage() {
    await requireAdmin();
    const supabase = await createClient();
    const { data: devices, error } = await supabase
        .from("device")
        .select("id, name, profile, status, console_version, last_seen_at, created_at")
        .order("created_at", { ascending: false });
    if (error) throw new Error(`Couldn't load the devices: ${error.message}`);

    return (
        <div className="space-y-6">
            <h1 className="font-display text-3xl font-bold tracking-tight">Devices</h1>
            <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
                <Collapsible title="Laptops" hint={devices.length} defaultOpen>
                    {devices.length === 0 ? (
                        <p className="text-mist">No laptops activated yet.</p>
                    ) : (
                        <ul className="max-h-[min(36rem,65vh)] divide-y divide-ink/10 overflow-y-auto pr-1">
                            {devices.map((device) => (
                                <li key={device.id} className="space-y-2 py-4 first:pt-0">
                                    <p className="break-words font-bold">
                                        {device.name}
                                        {device.status === "revoked" && (
                                            <span className="text-emberink"> · Revoked</span>
                                        )}
                                    </p>
                                    <div className="break-words text-sm text-mist">
                                        {describeProfile(device.profile).map((line) => (
                                            <p key={line}>{line}</p>
                                        ))}
                                        <p>
                                            Version {device.console_version ?? "unknown"} ·
                                            activated {showTime(device.created_at)}
                                            {device.last_seen_at &&
                                                ` · last seen ${showTime(device.last_seen_at)}`}
                                        </p>
                                    </div>
                                    <div className="flex flex-wrap items-center gap-3">
                                        <form
                                            action={renameDevice.bind(null, device.id)}
                                            className="flex gap-2"
                                        >
                                            <input
                                                name="name"
                                                // A new key shows the saved name after renaming.
                                                key={device.name}
                                                defaultValue={device.name}
                                                required
                                                maxLength={60}
                                                aria-label={`Name of ${device.name}`}
                                                className="w-48 rounded-xl border border-ink/15 bg-paper/80 px-3 py-2"
                                            />
                                            <button type="submit" className={button("soft", "sm")}>
                                                Rename
                                            </button>
                                        </form>
                                        {device.status === "active" && (
                                            <RevokeButton
                                                name={device.name}
                                                revoke={revokeDevice.bind(null, device.id)}
                                            />
                                        )}
                                    </div>
                                </li>
                            ))}
                        </ul>
                    )}
                </Collapsible>
                <Collapsible title="Add a laptop">
                    <NewCodePanel />
                </Collapsible>
            </div>
        </div>
    );
}
