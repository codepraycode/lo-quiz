import { z } from "zod";

// NFC joins letters and their tone marks, so "ọ" counts once however it was typed.
export const cleanText = z.string().transform((value) => value.normalize("NFC").trim());

// Counts characters as the database does, not UTF-16 units as `.length` does.
export const fits = (max: number) => (value: string) => [...value].length <= max;
