// CSV for spreadsheets (spec §6.5).

export type Cell = string | number | null;

// Excel reads a file as UTF-8 only if it starts with this mark, so names keep their tone marks.
const BOM = "﻿";
// Written plainly, a spreadsheet changes these: a phone number becomes 2.34803E+12 with no +,
// and a score of 2/3 becomes the 2nd of March.
const KEEP_AS_TYPED = /^(\+234\d{10}|\d+\/\d+)$/;
// A spreadsheet runs text starting with one of these as a formula. Some of ours is typed by
// the public.
const FORMULA = /^[=+\-@\t\r]/;

function cell(value: Cell): string {
    if (value === null) return "";
    if (typeof value === "number") return String(value);

    let text = value;
    // As a formula giving text, it stays as typed.
    if (KEEP_AS_TYPED.test(value)) text = `="${value}"`;
    // A leading apostrophe makes the rest plain text.
    else if (FORMULA.test(value)) text = `'${value}`;

    return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

/** One file's contents. Each row is a list of cells. */
export const toCsv = (rows: readonly (readonly Cell[])[]) =>
    BOM + rows.map((row) => `${row.map(cell).join(",")}\r\n`).join("");
