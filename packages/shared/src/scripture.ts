// Bible references in free text: "John 3:16", "1 Cor. 13:4-7", "Ps 23", "Matthew 5-7".
// People type these however they like, so this only recognises them. It never changes what was
// typed and never refuses anything: a reference it cannot read is simply shown as plain text.

/** The 66 books, in order, with how many chapters each has. */
const BOOKS = [
    ["Genesis", 50, ["gen", "gn"]],
    ["Exodus", 40, ["exod", "exo", "ex"]],
    ["Leviticus", 27, ["lev"]],
    ["Numbers", 36, ["num", "nm"]],
    ["Deuteronomy", 34, ["deut", "deu", "dt"]],
    ["Joshua", 24, ["josh", "jos"]],
    ["Judges", 21, ["judg", "jdg", "jg"]],
    ["Ruth", 4, ["rth"]],
    ["1 Samuel", 31, ["1 sam", "1 sm"]],
    ["2 Samuel", 24, ["2 sam", "2 sm"]],
    ["1 Kings", 22, ["1 kgs", "1 ki", "1 kin"]],
    ["2 Kings", 25, ["2 kgs", "2 ki", "2 kin"]],
    ["1 Chronicles", 29, ["1 chron", "1 chr", "1 ch"]],
    ["2 Chronicles", 36, ["2 chron", "2 chr", "2 ch"]],
    ["Ezra", 10, ["ezr"]],
    ["Nehemiah", 13, ["neh"]],
    ["Esther", 10, ["esth", "est"]],
    ["Job", 42, []],
    ["Psalms", 150, ["psalm", "ps", "psa", "pss", "pslm", "psm"]],
    ["Proverbs", 31, ["prov", "pro", "prv"]],
    ["Ecclesiastes", 12, ["eccles", "eccl", "ecc", "qoh"]],
    ["Song of Solomon", 8, ["song of songs", "song", "songs", "sos"]],
    ["Isaiah", 66, ["isa"]],
    ["Jeremiah", 52, ["jer", "jr"]],
    ["Lamentations", 5, ["lam"]],
    ["Ezekiel", 48, ["ezek", "eze", "ezk"]],
    ["Daniel", 12, ["dan"]],
    ["Hosea", 14, ["hos"]],
    ["Joel", 3, []],
    ["Amos", 9, []],
    ["Obadiah", 1, ["obad"]],
    ["Jonah", 4, ["jnh", "jon"]],
    ["Micah", 7, ["mic"]],
    ["Nahum", 3, ["nah"]],
    ["Habakkuk", 3, ["hab"]],
    ["Zephaniah", 3, ["zeph", "zep"]],
    ["Haggai", 2, ["hag"]],
    ["Zechariah", 14, ["zech", "zec"]],
    ["Malachi", 4, ["mal"]],
    ["Matthew", 28, ["matt", "mat", "mt"]],
    ["Mark", 16, ["mrk", "mk"]],
    ["Luke", 24, ["luk", "lk"]],
    ["John", 21, ["joh", "jhn", "jn"]],
    ["Acts", 28, []],
    ["Romans", 16, ["rom", "rm"]],
    ["1 Corinthians", 16, ["1 cor", "1 co"]],
    ["2 Corinthians", 13, ["2 cor", "2 co"]],
    ["Galatians", 6, ["gal"]],
    ["Ephesians", 6, ["eph", "ephes"]],
    ["Philippians", 4, ["phil", "php"]],
    ["Colossians", 4, ["col"]],
    ["1 Thessalonians", 5, ["1 thess", "1 thes", "1 th"]],
    ["2 Thessalonians", 3, ["2 thess", "2 thes", "2 th"]],
    ["1 Timothy", 6, ["1 tim", "1 ti"]],
    ["2 Timothy", 4, ["2 tim", "2 ti"]],
    ["Titus", 3, ["tit"]],
    ["Philemon", 1, ["philem", "phm"]],
    ["Hebrews", 13, ["heb"]],
    ["James", 5, ["jas"]],
    ["1 Peter", 5, ["1 pet", "1 pt"]],
    ["2 Peter", 3, ["2 pet", "2 pt"]],
    ["1 John", 5, ["1 jn", "1 jhn", "1 joh"]],
    ["2 John", 1, ["2 jn", "2 jhn", "2 joh"]],
    ["3 John", 1, ["3 jn", "3 jhn", "3 joh"]],
    ["Jude", 1, ["jud"]],
    ["Revelation", 22, ["revelations", "rev", "rv"]],
] as const;

/** Name as it is shown: "John", "1 Corinthians". */
export type BookName = (typeof BOOKS)[number][0];

const lookup = new Map<string, number>();
BOOKS.forEach(([name, , aliases], index) => {
    lookup.set(name.toLowerCase(), index);
    for (const alias of aliases) {
        lookup.set(alias, index);
    }
});

export type ScriptureReference = {
    book: BookName;
    /** The first chapter. */
    chapter: number;
    /** Set for a run of chapters: "Matthew 5-7". */
    endChapter?: number;
    /** What follows the colon, tidied: "16", "4–7", "1–2:3", "28, 31–32". */
    verses?: string;
    /** How it reads, tidied: "John 3:16–18". */
    label: string;
};

export type ScriptureSegment =
    | { kind: "text"; text: string }
    | { kind: "reference"; text: string; reference: ScriptureReference };

const DASH = "[-\\u2013\\u2014]";
// Verses after a colon: "16", "16-18", "28,31-32", "1-2:3" (into the next chapter).
const VERSES = `\\d{1,3}(?:\\s*${DASH}\\s*\\d{1,3}(?:\\s*:\\s*\\d{1,3})?|\\s*,\\s*\\d{1,3})*`;
// A digit may touch the name ("1Cor"); a word or Roman numeral needs a space or dot after it, or the
// "I" at the start of "Isaiah" would be read as "I John".
const NUMBER_WORDS = "[1-3]|(?:1st|2nd|3rd|first|second|third|i{1,3})(?=[.\\s])";
// An optional number ("1", "II", "Second"), a name, then a chapter and what follows it.
const PATTERN = new RegExp(
    `\\b((?:${NUMBER_WORDS})\\.?\\s*)?([a-z]+(?:\\s+of\\s+(?:solomon|songs))?)\\.?\\s*` +
        `(\\d{1,3})(?:\\s*(?::|\\.(?=\\d))\\s*(${VERSES})|\\s*${DASH}\\s*(\\d{1,3})(?!\\s*[:.]\\s*\\d))?`,
    "gi",
);

const NUMBERS: Record<string, string> = {
    "1st": "1",
    first: "1",
    i: "1",
    "2nd": "2",
    second: "2",
    ii: "2",
    "3rd": "3",
    third: "3",
    iii: "3",
};

/** Psalms is the book; one of them is "Psalm 23". */
const shown = (book: BookName) => (book === "Psalms" ? "Psalm" : book);

const tidyVerses = (verses: string) =>
    verses.replace(/\s+/g, "").replace(/[-—]/g, "–").replace(/,/g, ", ");

/** The book a name stands for, or null. `number` is the "1" in "1 John", as typed. */
function findBook(number: string | undefined, name: string): number | null {
    const bare = name.toLowerCase().replace(/\s+/g, " ");
    const n = number
        ? (NUMBERS[number.toLowerCase().replace(/[.\s]/g, "")] ?? number.trim().replace(/\.$/, ""))
        : "";
    const found = lookup.get(n ? `${n} ${bare}` : bare);
    // A number in front of a book that never has one ("2 John" is real, "2 Mark" is not).
    return found ?? null;
}

/** Splits `input` into plain text and the Bible references found in it. */
export function parseScripture(input: string): ScriptureSegment[] {
    const segments: ScriptureSegment[] = [];
    let last = 0;
    PATTERN.lastIndex = 0;

    for (let match = PATTERN.exec(input); match !== null; match = PATTERN.exec(input)) {
        const [text, number, name = "", chapterText = "", verses, endText] = match;
        const index = findBook(number, name);
        const row = index === null ? null : BOOKS[index];
        if (!row) {
            // Not a book ("see 1 John 3:16" starts at "see 1"): look again from the next word.
            PATTERN.lastIndex = match.index + 1;
            continue;
        }

        const [book, chapters] = row;
        const single = chapters === 1;
        const chapter = Number(chapterText);
        const end = endText === undefined ? undefined : Number(endText);
        let reference: ScriptureReference | null = null;

        if (single && verses === undefined) {
            // "Jude 3", "Philemon 4": the number is a verse (or a run of verses).
            reference = {
                book,
                chapter: 1,
                verses: tidyVerses(end === undefined ? chapterText : `${chapterText}-${end}`),
                label: `${book} ${chapterText}${end === undefined ? "" : `–${end}`}`,
            };
        } else if (chapter >= 1 && chapter <= chapters) {
            const tidy = verses === undefined ? undefined : tidyVerses(verses);
            if (end !== undefined) {
                if (end > chapter && end <= chapters) {
                    reference = {
                        book,
                        chapter,
                        endChapter: end,
                        label: `${book} ${chapter}–${end}`,
                    };
                }
            } else {
                reference = {
                    book,
                    chapter,
                    ...(tidy === undefined ? {} : { verses: tidy }),
                    label: `${shown(book)} ${chapter}${tidy === undefined ? "" : `:${tidy}`}`,
                };
            }
        }
        if (!reference) {
            // A real book with a chapter it does not have ("John 99"): left as plain text.
            PATTERN.lastIndex = match.index + 1;
            continue;
        }

        if (match.index > last)
            segments.push({ kind: "text", text: input.slice(last, match.index) });
        segments.push({ kind: "reference", text, reference });
        last = match.index + text.length;
    }

    if (last < input.length) segments.push({ kind: "text", text: input.slice(last) });
    return segments;
}

/** Just the references, in the order they appear. */
export function scriptureReferences(input: string): ScriptureReference[] {
    return parseScripture(input).flatMap((segment) =>
        segment.kind === "reference" ? [segment.reference] : [],
    );
}
