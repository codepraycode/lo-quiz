import type { GameState, RejectionCode, Step } from "./types";

// A rejected action changes nothing: the very same state goes back.
export const reject = (state: GameState, code: RejectionCode): Step => ({
    state,
    events: [{ type: "rejected", code }],
});
