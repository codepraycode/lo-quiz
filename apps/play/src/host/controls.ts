import type { HostState } from "@lo-quiz/shared";
import { strings } from "../strings";

export type Session = Exclude<HostState, { screen: "waiting" }>;

export type Control = {
    event: `host:${"start" | "next" | "skip" | "pause" | "resume" | "end" | "newGame"}`;
    label: string;
    /** Asked first, for what can't be undone. */
    confirm?: string;
    primary?: boolean;
    disabled?: boolean;
};

const isPaused = (state: Session) => "paused" in state && state.paused === true;

/** People and settings change only between questions (spec §2.3, §2.4). */
export function canChange(state: Session): boolean {
    if (state.screen === "ended") return false;
    return isPaused(state) || state.screen === "lobby" || state.screen === "question_closed";
}

/** The buttons that make sense now. The console still has the last word. */
export function controlsFor(state: Session): Control[] {
    const text = strings.dashboard;
    if (state.screen === "ended") {
        return [
            {
                event: "host:newGame",
                label: text.newGame,
                confirm: text.confirmNewGame,
                primary: true,
            },
        ];
    }

    const end: Control = { event: "host:end", label: text.end, confirm: text.confirmEnd };
    const pause: Control = { event: "host:pause", label: text.pause };
    if (isPaused(state)) {
        return [{ event: "host:resume", label: text.resume, primary: true }, end];
    }

    switch (state.screen) {
        case "lobby":
            return [
                {
                    event: "host:start",
                    label: text.start,
                    primary: true,
                    disabled: state.registered === 0,
                },
                pause,
                end,
            ];
        case "question_ready":
            return [end];
        case "question_open":
            return [{ event: "host:skip", label: text.skip, confirm: text.confirmSkip }, end];
        case "question_closed": {
            const last = state.index + 1 === state.total;
            return [
                { event: "host:next", label: last ? text.finish : text.next, primary: true },
                pause,
                end,
            ];
        }
    }
}
