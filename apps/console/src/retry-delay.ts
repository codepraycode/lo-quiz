const FIRST_MS = 5_000;
const LONGEST_MS = 5 * 60_000;

/**
 * How long to wait before trying an upload again, after this many failures in a row:
 * 5 s, doubling up to 5 min (spec §5.4).
 */
export function retryDelayMs(failures: number): number {
    return Math.min(FIRST_MS * 2 ** Math.max(0, failures - 1), LONGEST_MS);
}
