// The host PIN is remembered for this tab only, so a reload doesn't interrupt a game.
const KEY = "loquiz.hostPin";

export function readPin(): string | null {
    try {
        return window.sessionStorage.getItem(KEY);
    } catch {
        return null;
    }
}

export function savePin(pin: string | null) {
    try {
        if (pin === null) window.sessionStorage.removeItem(KEY);
        else window.sessionStorage.setItem(KEY, pin);
    } catch {
        // Storage blocked: the host types the PIN again after a reload.
    }
}
