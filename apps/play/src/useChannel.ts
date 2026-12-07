import { PROTOCOL_VERSION, syncClockSchema } from "@lo-quiz/shared";
import { useCallback, useEffect, useRef, useState } from "react";
import { io, type Socket } from "socket.io-client";
import type { z } from "zod";

export type Channel<State> = {
    /** null until the console has sent one. */
    state: State | null;
    connected: boolean;
    /** Why the console refused the connection, if it did. */
    refused: string | null;
    /** Add to this device's clock to get the laptop's. */
    clockOffset: number;
    /** Sends a message and returns the console's reply, or null if none came. */
    send: (event: string, payload?: object, waitMs?: number) => Promise<unknown>;
};

/** Connects to one of the console's channels and keeps its latest state. */
export function useChannel<State>(
    namespace: "/play" | "/screen" | "/host",
    schema: z.ZodType<State>,
    auth: () => object = () => ({}),
    /** Called with the first state after each connection and reconnection. */
    onFresh?: (state: State) => void,
): Channel<State> {
    const [state, setState] = useState<State | null>(null);
    const [connected, setConnected] = useState(false);
    const [refused, setRefused] = useState<string | null>(null);
    const [clockOffset, setClockOffset] = useState(0);
    const socket = useRef<Socket | null>(null);
    // Read at every (re)connection, so it can change without a new socket.
    const authRef = useRef(auth);
    authRef.current = auth;
    const onFreshRef = useRef(onFresh);
    onFreshRef.current = onFresh;

    useEffect(() => {
        const connection = io(namespace, {
            auth: (done) => done({ v: PROTOCOL_VERSION, ...authRef.current() }),
        });
        socket.current = connection;
        let awaitingState = true;

        connection.on("connect", () => {
            awaitingState = true;
            setConnected(true);
            setRefused(null);
        });
        connection.on("disconnect", (reason) => {
            setConnected(false);
            // The console closed it on purpose, so it won't reconnect by itself.
            if (reason === "io server disconnect") setRefused("signed_out");
        });
        connection.on("connect_error", (error) => setRefused(error.message));
        connection.on("sync:clock", (data) => {
            const clock = syncClockSchema.safeParse(data);
            if (clock.success) setClockOffset(clock.data.serverNow - Date.now());
        });
        connection.on("state", (data) => {
            const parsed = schema.safeParse(data);
            // A state this page can't read means it is from another version.
            if (!parsed.success) return setRefused("protocol_mismatch");
            setState(parsed.data);
            if (!awaitingState) return;
            awaitingState = false;
            onFreshRef.current?.(parsed.data);
        });
        return () => {
            connection.close();
        };
    }, [namespace, schema]);

    const send = useCallback(async (event: string, payload: object = {}, waitMs = 5000) => {
        // Socket.IO would queue it and send it later by itself. Sending late is our decision.
        if (!socket.current?.connected) return null;
        try {
            return await socket.current.timeout(waitMs).emitWithAck(event, payload);
        } catch {
            return null;
        }
    }, []);

    return { state, connected, refused, clockOffset, send };
}
