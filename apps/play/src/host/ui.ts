// The dashboard's building blocks: the same ones the other screens use, under the names the
// host files already know.
import { button, CARD, FIELD as TEXT_FIELD } from "@lo-quiz/ui";

export const PANEL = `${CARD} p-5`;
export const FIELD = TEXT_FIELD;
export const BUTTON = button("soft");
export const PRIMARY = button("primary");

/** Sends one message to the console. false if it was refused or got no reply. */
export type Run = (event: string, payload?: object) => Promise<boolean>;
