// Dates for the admin forms. Safe to use in the browser. A plain date is "2026-12-13" and is read
// as UTC, so it never slides a day with the computer's time zone (the same rule as `showDate`).

const DAY_MS = 24 * 60 * 60 * 1000;
const longFormat = new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
});

/** A date as the text of a date box: "2026-12-13". */
export const dateText = (date: Date) => date.toISOString().slice(0, 10);

/** The calendar day it is on a computer's own clock, as a date. */
export const today = (now = new Date()) =>
    new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));

/** "Sunday, 13 December 2026", or null for text that is not a real date. */
export function longDate(text: string): string | null {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return null;
    const date = new Date(`${text}T00:00:00Z`);
    return Number.isNaN(date.getTime()) || dateText(date) !== text ? null : longFormat.format(date);
}

/**
 * The next Sunday on or after `from`: today, if today is a Sunday. `later` moves on that many
 * more weeks.
 */
export function sunday(from: Date, later = 0): Date {
    const toGo = (7 - from.getUTCDay()) % 7;
    return new Date(from.getTime() + (toGo + 7 * later) * DAY_MS);
}

// Cut-offs are typed in Nigerian time (UTC+1, always), whatever the computer's own zone is.
const OFFSET_MS = 60 * 60 * 1000;
const cutoffDayFormat = new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
});

/** A moment as the text of a date-and-time box, in Nigerian time: "2026-12-12T18:00". */
export const cutoffText = (moment: number) =>
    new Date(moment + OFFSET_MS).toISOString().slice(0, 16);

/** The moment `hours` o'clock in Nigeria on a date, such as the day before a quiz at 6 pm. */
export const atNigerianHour = (date: Date, hour: number) =>
    cutoffText(date.getTime() + hour * 60 * 60 * 1000 - OFFSET_MS);

/** "Saturday 12 December 6:00 pm", or null for text that is not a real date and time. */
export function longCutoff(text: string): string | null {
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(text)) return null;
    const moment = new Date(`${text}:00Z`);
    if (Number.isNaN(moment.getTime())) return null;
    // The clock is written by hand: the words Intl puts between a day and a time differ by browser.
    const hour = moment.getUTCHours();
    const minutes = String(moment.getUTCMinutes()).padStart(2, "0");
    const clock = `${hour % 12 || 12}:${minutes} ${hour < 12 ? "am" : "pm"}`;
    return `${cutoffDayFormat.format(moment).replace(",", "")} ${clock}`;
}
