import { PROTOCOL_VERSION } from "@lo-quiz/shared";
import { useEffect, useState } from "react";
import { io } from "socket.io-client";
import { strings } from "./strings";

/** Connects to one engine channel and reports the connection state as text. */
export function useConnection(namespace: "/play" | "/screen"): string {
    const [status, setStatus] = useState<string>(strings.connecting);

    useEffect(() => {
        const socket = io(namespace, { auth: { v: PROTOCOL_VERSION } });
        socket.on("connect", () => setStatus(strings.connected));
        socket.on("disconnect", () => setStatus(strings.reconnecting));
        socket.on("connect_error", (error) =>
            setStatus(
                error.message === "protocol_mismatch" ? strings.outdated : strings.reconnecting,
            ),
        );
        return () => {
            socket.close();
        };
    }, [namespace]);

    return status;
}
