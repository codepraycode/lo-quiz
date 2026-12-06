export const PANEL = "rounded-2xl bg-white/5 p-4";
export const FIELD = "w-full rounded-lg border border-white/25 bg-night px-3 py-2";
export const BUTTON = "rounded-lg bg-white/15 px-4 py-2 font-semibold disabled:opacity-40";
export const PRIMARY = "rounded-lg bg-gold px-5 py-2 font-bold text-night disabled:opacity-40";

/** Sends one message to the console. false if it was refused or got no reply. */
export type Run = (event: string, payload?: object) => Promise<boolean>;
