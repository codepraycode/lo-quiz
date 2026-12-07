// Comparing console versions (spec §5.2).

export type VersionStanding = "current" | "update_available" | "too_old";

/** The numbers of "1.4.0" or "1.4.0-beta". null if it isn't a version. */
function parts(version: string): number[] | null {
    const match = version.match(/^(\d+)\.(\d+)\.(\d+)(-[0-9A-Za-z.-]+)?$/);
    return match ? [Number(match[1]), Number(match[2]), Number(match[3])] : null;
}

function isBelow(version: number[], other: string): boolean {
    const wanted = parts(other);
    if (!wanted) return false;
    const differs = version.findIndex((n, i) => n !== wanted[i]);
    return differs >= 0 && (version[differs] ?? 0) < (wanted[differs] ?? 0);
}

/**
 * Where a console stands. A development build ("…-dev") and anything that isn't a version
 * are never told to update: a typing slip must not lock every laptop out.
 */
export function versionStanding(
    version: string,
    { latest, minimum }: { latest: string; minimum: string },
): VersionStanding {
    const own = version.endsWith("-dev") ? null : parts(version);
    if (!own) return "current";
    if (isBelow(own, minimum)) return "too_old";
    return isBelow(own, latest) ? "update_available" : "current";
}
