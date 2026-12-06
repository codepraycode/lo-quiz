import { networkInterfaces } from "node:os";

// Home and church routers use these ranges.
const PRIVATE = /^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/;
// Docker, virtual machines and VPNs: phones can't reach these.
const VIRTUAL = /^(docker|br-|veth|virbr|vmnet|vboxnet|tun|tap|tailscale|zt|utun)/i;

/** The laptop's address on the room's network, or null if it isn't on one. */
export function lanAddress(interfaces = networkInterfaces()): string | null {
    const addresses = Object.entries(interfaces)
        .filter(([name]) => !VIRTUAL.test(name))
        .flatMap(([, list]) => list ?? [])
        .filter((a) => a.family === "IPv4" && !a.internal)
        .map((a) => a.address);
    return addresses.find((a) => PRIVATE.test(a)) ?? addresses[0] ?? null;
}
