// The one running game: holds the engine's state, gives it the time and runs its timer.

import type { ErrorCode } from "@lo-quiz/shared";
import type { GameLog } from "./database";
import { nextTickAt } from "./engine/question-cycle";
import { replay, type SavedAction } from "./engine/recovery";
import { initialState, step } from "./engine/step";
import type { Action, GameEvent, GameState } from "./engine/types";

export type Clock = {
    now(): number;
    /** Runs `fn` after `ms`. Returns a way to cancel it. */
    schedule(fn: () => void, ms: number): () => void;
};

export const systemClock: Clock = {
    now: () => Date.now(),
    schedule(fn, ms) {
        const timer = setTimeout(fn, ms);
        return () => clearTimeout(timer);
    },
};

export type Applied = { ok: true; events: GameEvent[] } | { ok: false; code: ErrorCode };

/** Without a log, nothing is saved (tests). */
export function createGame({ clock = systemClock, log }: { clock?: Clock; log?: GameLog } = {}) {
    let state: GameState = initialState;
    let cancelTimer: (() => void) | undefined;
    const listeners = new Set<() => void>();

    // One timer, always set from the state.
    function arm() {
        cancelTimer?.();
        const due = nextTickAt(state);
        if (due === null) return;
        cancelTimer = clock.schedule(tick, Math.max(0, due - clock.now()));
    }

    function tick() {
        try {
            // Timers can fire a little early: the engine refuses, so wait again.
            if (!apply({ type: "tick" }).ok) arm();
        } catch (error) {
            console.error("Could not save the game. Trying again.", error);
            cancelTimer = clock.schedule(tick, 1000);
        }
    }

    function publish() {
        arm();
        for (const listener of listeners) listener();
    }

    /** Applies the actions in order. If the engine refuses one, none of them happens. */
    function apply(...actions: Action[]): Applied {
        let next = state;
        const accepted: SavedAction[] = [];
        const events: GameEvent[] = [];

        for (const action of actions) {
            const at = clock.now();
            const result = step(next, action, at);
            const [first] = result.events;
            if (first?.type === "rejected") return { ok: false, code: first.code };
            next = result.state;
            accepted.push({ action, at });
            events.push(...result.events);
        }

        // Saved before any screen hears of it (spec §3). If saving fails, nothing happens.
        log?.save(accepted);
        state = next;
        publish();
        return { ok: true, events };
    }

    return {
        apply,
        state: () => state,
        /** Sends the screens their state again: something outside the game has changed. */
        refresh: publish,
        /** Forgets this session, ready for the next. */
        reset() {
            // A game the cloud has isn't kept on the laptop (spec §7.2).
            if (state.phase === "submitted") log?.discard();
            else log?.archive("new_game", clock.now());
            state = initialState;
            publish();
        },
        /**
         * Brings back the saved game, paused. Returns what went wrong if it can't be read,
         * after keeping it aside.
         */
        restore(): string | null {
            try {
                state = replay(log?.read() ?? []);
            } catch (error) {
                log?.archive("unreadable", clock.now());
                state = initialState;
                publish();
                return error instanceof Error ? error.message : String(error);
            }
            if (!apply({ type: "recover" }).ok) publish();
            return null;
        },
        now: () => clock.now(),
        /** Calls `listener` after every change. */
        subscribe(listener: () => void) {
            listeners.add(listener);
        },
        stop() {
            cancelTimer?.();
            listeners.clear();
        },
    };
}
export type Game = ReturnType<typeof createGame>;
