// How good a connection is, and the text of a QR code that joins a Wi-Fi (spec §4.2, §4.4).

/** Bars to show: 0 is no connection, 4 the best. */
export type SignalLevel = 0 | 1 | 2 | 3 | 4;

/** The longest reply times, in ms, that still earn 4, 3 and 2 bars. */
export const SIGNAL_LIMITS = {
    /** A phone to the laptop, over the room's Wi-Fi. */
    local: [150, 400, 1000],
    /** The laptop to the cloud, over the internet. */
    internet: [500, 1000, 2000],
} as const;

/** From how long a reply took. null means none came. */
export function signalLevel(ms: number | null, path: keyof typeof SIGNAL_LIMITS): SignalLevel {
    if (ms === null) return 0;
    const [best, good, fair] = SIGNAL_LIMITS[path];
    if (ms <= best) return 4;
    if (ms <= good) return 3;
    return ms <= fair ? 2 : 1;
}

const escapeWifi = (value: string) => value.replace(/([\\;,:"])/g, "\\$1");

/** What a phone camera reads to join a network. A null password means an open network. */
export function wifiQrText(name: string, password: string | null): string {
    const secret = password === null ? "T:nopass" : `T:WPA;P:${escapeWifi(password)}`;
    return `WIFI:${secret};S:${escapeWifi(name)};;`;
}
