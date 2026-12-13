// Who is connecting? Setting the host PIN is allowed only from a browser on the laptop itself.

type Headers = Record<string, string | string[] | undefined>;

const LOOPBACK = new Set(["127.0.0.1", "::1", "::ffff:127.0.0.1"]);
const LOCAL_NAMES = new Set(["localhost", "127.0.0.1", "[::1]"]);

const isLocalName = (url: string) => {
    try {
        return LOCAL_NAMES.has(new URL(url).hostname);
    } catch {
        return false;
    }
};

/**
 * `address` is for counting wrong PINs. `onLaptop` is true only if:
 * - the connection comes from the laptop, and so does everything it was forwarded for
 *   (the online tunnel and the development server connect from the laptop on behalf of others);
 * - the browser opened it as `localhost`, from a page on `localhost`, so another website
 *   open on the laptop can't reach in.
 */
export function clientOf({ address, headers }: { address: string; headers: Headers }) {
    const forwarded = [headers["x-forwarded-for"] ?? []]
        .flat()
        .flatMap((value) => value.split(","))
        .map((value) => value.trim())
        .filter(Boolean);

    // Only the laptop's own forwarders are believed about who they speak for.
    const relayed = LOOPBACK.has(address) ? forwarded.at(-1) : undefined;
    const { host, origin } = headers;

    return {
        address: relayed ?? address,
        onLaptop:
            LOOPBACK.has(address) &&
            forwarded.every((value) => LOOPBACK.has(value)) &&
            isLocalName(`http://${host}`) &&
            (origin === undefined || isLocalName(String(origin))),
    };
}
