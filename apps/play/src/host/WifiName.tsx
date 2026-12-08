import { type FormEvent, useState } from "react";
import { strings } from "../strings";
import { BUTTON, FIELD, type Run } from "./ui";

type Props = {
    saved: string;
    /** The TV is showing a code that joins this Wi-Fi. */
    hasQr: boolean;
    run: Run;
};

/**
 * The Wi-Fi name shown on the TV, which the console fills in when it can read it, and the
 * password for the TV's joining code. The password is never sent back to a dashboard.
 */
export function WifiName({ saved, hasQr, run }: Props) {
    const [name, setName] = useState(saved);
    const [password, setPassword] = useState("");
    const [open, setOpen] = useState(false);
    const text = strings.dashboard;
    const unchanged = name.trim() === saved && !password && !open;

    async function submit(event: FormEvent) {
        event.preventDefault();
        const changed = await run("host:setWifiName", {
            wifiName: name,
            ...(open ? { open: true } : password ? { password } : {}),
        });
        if (changed) setPassword("");
    }

    return (
        <form className="space-y-3" onSubmit={submit}>
            <label className="block space-y-1">
                <span className="text-sm font-medium text-mist">{text.wifiName}</span>
                <input
                    className={FIELD}
                    name="wifiName"
                    maxLength={32}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                />
            </label>
            <label className="block space-y-1">
                <span className="text-sm font-medium text-mist">{text.wifiPassword}</span>
                <input
                    className={FIELD}
                    name="wifiPassword"
                    type="password"
                    autoComplete="off"
                    maxLength={63}
                    disabled={open}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                />
            </label>
            <label className="flex items-center gap-2 text-sm">
                <input
                    type="checkbox"
                    className="h-5 w-5 accent-royal"
                    checked={open}
                    onChange={(e) => setOpen(e.target.checked)}
                />
                {text.wifiOpen}
            </label>
            <p className="text-sm text-mist">{hasQr ? text.wifiQrOn : text.wifiQrHelp}</p>
            <div className="flex gap-2">
                <button type="submit" className={BUTTON} disabled={!name.trim() || unchanged}>
                    {text.save}
                </button>
                {hasQr && (
                    <button
                        type="button"
                        className={BUTTON}
                        onClick={() => run("host:setWifiName", { wifiName: saved, password: "" })}
                    >
                        {text.wifiQrRemove}
                    </button>
                )}
            </div>
        </form>
    );
}
