// What a teacher confirms before sending a question: who they are, that they are 18 or older,
// and that they agree to the terms and privacy policy. Checked in the browser to save a round
// trip; it is not sent or stored (docs/privacy-and-data.md).
import { normaliseName, normalisePhone } from "@lo-quiz/shared";

export const TEACHER_ENTRY = {
    name: "Enter your name using letters (2 to 60 characters).",
    phone: "Enter a Nigerian mobile number, like 0803 123 4567.",
    adult: "Lo! Quiz is for people aged 18 and over. Tick the box to say you are 18 or older.",
    agree: "Please tick the box to agree to the terms and privacy policy.",
} as const;

/** What is wrong with the form, or null. Name and number first, then age, then the agreement. */
export function teacherProblem(
    name: string,
    phone: string,
    adult: boolean,
    agreed: boolean,
): string | null {
    if (!normaliseName(name)) return TEACHER_ENTRY.name;
    if (!normalisePhone(phone)) return TEACHER_ENTRY.phone;
    if (!adult) return TEACHER_ENTRY.adult;
    if (!agreed) return TEACHER_ENTRY.agree;
    return null;
}
