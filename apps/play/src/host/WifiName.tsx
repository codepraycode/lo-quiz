import { type FormEvent, useState } from "react";
import { strings } from "../strings";
import { BUTTON, FIELD, type Run } from "./ui";

/** The browser can't read the Wi-Fi's name, so the host types it. It is shown on the TV. */
export function WifiName({ saved, run }: { saved: string; run: Run }) {
    const [name, setName] = useState(saved);

    function submit(event: FormEvent) {
        event.preventDefault();
        run("host:setWifiName", { wifiName: name });
    }

    return (
        <form className="flex items-end gap-2" onSubmit={submit}>
            <label className="flex-1 space-y-1">
                <span className="text-sm font-medium text-mist">{strings.dashboard.wifiName}</span>
                <input
                    className={FIELD}
                    name="wifiName"
                    maxLength={32}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                />
            </label>
            <button type="submit" className={BUTTON} disabled={name.trim() === saved}>
                {strings.dashboard.save}
            </button>
        </form>
    );
}
