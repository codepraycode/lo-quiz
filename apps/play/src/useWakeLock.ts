import { useEffect } from "react";

/**
 * Stops the screen sleeping, where the browser allows it. Browsers offer this only to
 * `localhost` and HTTPS pages: the TV on the laptop has it, a phone on the Wi-Fi does not.
 */
export function useWakeLock() {
    useEffect(() => {
        let lock: WakeLockSentinel | undefined;
        let gone = false;

        const request = async () => {
            if (document.visibilityState !== "visible" || !("wakeLock" in navigator)) return;
            try {
                lock = await navigator.wakeLock.request("screen");
                if (gone) await lock.release();
            } catch {
                // Refused (low battery, for example). The screen can still be used.
            }
        };

        request();
        // The browser drops the lock when the page is hidden.
        document.addEventListener("visibilitychange", request);
        return () => {
            gone = true;
            document.removeEventListener("visibilitychange", request);
            lock?.release().catch(() => {});
        };
    }, []);
}
