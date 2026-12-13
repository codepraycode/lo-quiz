// Facts the legal pages share, kept in one place so they cannot disagree.

/** Change this whenever the wording of any legal page changes in a way that matters. */
export const LEGAL_UPDATED = { iso: "2026-12-08", text: "8 December 2026" } as const;

/** Where people reach us. Public, so nobody should put personal details in what they write. */
export const CONTACT_URL = "https://github.com/codepraycode/lo-quiz/issues";

/** Nigeria's data protection regulator, where a complaint can be made. */
export const REGULATOR = { name: "Nigeria Data Protection Commission", url: "https://ndpc.gov.ng" };

export const LEGAL_LINKS = [
    { href: "/privacy", label: "Privacy policy" },
    { href: "/privacy/students", label: "For students and parents" },
    { href: "/terms", label: "Terms of use" },
    { href: "/cookies", label: "Cookies and storage" },
] as const;
