import { describe, expect, test } from "bun:test";
import { lanAddress } from "../join-address";

const ipv4 = (address: string, internal = false) =>
    ({ family: "IPv4", address, internal }) as never;

describe("lanAddress", () => {
    test("picks the room's network over loopback, Docker and VPNs", () => {
        const address = lanAddress({
            lo: [ipv4("127.0.0.1", true)],
            docker0: [ipv4("172.17.0.1")],
            tailscale0: [ipv4("100.64.0.1")],
            wlan0: [ipv4("192.168.1.20")],
        });
        expect(address).toBe("192.168.1.20");
    });

    test("is null with no network", () => {
        expect(lanAddress({ lo: [ipv4("127.0.0.1", true)] })).toBeNull();
    });
});
