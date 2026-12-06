// The only thing a phone keeps: proof of who it is in this session (spec §4.3).
// Not the name or number: nothing carries over to another session.
const KEY = "loquiz.sessionToken";

export function readToken(): string | undefined {
    try {
        return window.localStorage.getItem(KEY) ?? undefined;
    } catch {
        // Storage can be blocked. The student can still rejoin with their number.
        return undefined;
    }
}

export function saveToken(token: string) {
    try {
        window.localStorage.setItem(KEY, token);
    } catch {
        // As above.
    }
}
