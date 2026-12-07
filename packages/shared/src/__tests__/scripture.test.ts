import { describe, expect, test } from "bun:test";
import { parseScripture, scriptureReferences } from "../scripture";

const labels = (text: string) => scriptureReferences(text).map((ref) => ref.label);

describe("scripture references", () => {
    test("reads a chapter and verse however the dashes and spaces are typed", () => {
        expect(labels("John 3:16")).toEqual(["John 3:16"]);
        expect(labels("John 3 : 16")).toEqual(["John 3:16"]);
        expect(labels("John 3:16-18")).toEqual(["John 3:16–18"]);
        expect(labels("John 3:16 – 18")).toEqual(["John 3:16–18"]);
        expect(labels("Luke 2.10")).toEqual(["Luke 2:10"]);
    });

    test("reads whole chapters, runs of chapters and verse lists", () => {
        expect(labels("Romans 8")).toEqual(["Romans 8"]);
        expect(labels("Matthew 5-7")).toEqual(["Matthew 5–7"]);
        expect(labels("Psalm 23:1, 4-6")).toEqual(["Psalm 23:1, 4–6"]);
        expect(labels("Gen 1:1-2:3")).toEqual(["Genesis 1:1–2:3"]);
    });

    test("knows the usual short names and the numbered books", () => {
        expect(labels("1 Cor. 13:4-7")).toEqual(["1 Corinthians 13:4–7"]);
        expect(labels("1Cor 13")).toEqual(["1 Corinthians 13"]);
        expect(labels("II Timothy 3:16")).toEqual(["2 Timothy 3:16"]);
        expect(labels("Second Peter 1:3")).toEqual(["2 Peter 1:3"]);
        expect(labels("3rd John 4")).toEqual(["3 John 4"]);
        expect(labels("Rev. 21:4")).toEqual(["Revelation 21:4"]);
        expect(labels("Jn 1:1")).toEqual(["John 1:1"]);
    });

    test("says Psalm, not Psalms, for one of them", () => {
        expect(labels("Ps 23")).toEqual(["Psalm 23"]);
        expect(labels("Psalms 119:105")).toEqual(["Psalm 119:105"]);
    });

    test("reads the books that have only one chapter by their verse", () => {
        expect(labels("Jude 3")).toEqual(["Jude 3"]);
        expect(labels("Philemon 4-6")).toEqual(["Philemon 4–6"]);
        expect(labels("2 John 5")).toEqual(["2 John 5"]);
    });

    test("tells Isaiah, 1 John and Colossians apart from the words around them", () => {
        expect(labels("Isaiah 40:31")).toEqual(["Isaiah 40:31"]);
        expect(labels("see 1 John 3:16 and Rom 8:28")).toEqual(["1 John 3:16", "Romans 8:28"]);
        expect(labels("Col 3:2")).toEqual(["Colossians 3:2"]);
        expect(labels("Song of Solomon 2:1")).toEqual(["Song of Solomon 2:1"]);
    });

    test("finds several in one entry", () => {
        expect(labels("Ruth 1:16; Isaiah 40:31")).toEqual(["Ruth 1:16", "Isaiah 40:31"]);
        expect(labels("Compare Gen 1:1 with John 1:1.")).toEqual(["Genesis 1:1", "John 1:1"]);
    });

    test("finds one inside a verse, and keeps every word that is not a reference", () => {
        const parts = parseScripture("The Lord is my shepherd (Psalm 23:1) I shall not want.");
        expect(parts.map((part) => part.kind)).toEqual(["text", "reference", "text"]);
        expect(parts.map((part) => part.text).join("")).toBe(
            "The Lord is my shepherd (Psalm 23:1) I shall not want.",
        );
    });

    test("never loses or changes the words typed", () => {
        for (const text of [
            "",
            "no reference here",
            "1 Cor. 13:4-7, Ps 23",
            "John 99 and John 3:16",
            " Jude 3 ",
        ]) {
            expect(
                parseScripture(text)
                    .map((part) => part.text)
                    .join(""),
            ).toBe(text);
        }
    });

    test("leaves out a chapter the book does not have", () => {
        expect(labels("John 99")).toEqual([]);
        expect(labels("Jude 3")).toEqual(["Jude 3"]);
        expect(labels("Matthew 7-5")).toEqual([]);
        expect(labels("Obadiah 2:1")).toEqual([]);
    });

    test("is not fooled by short words that are also names", () => {
        // "is", "am", "he", "mar" and "act" are not names for books.
        expect(labels("The answer is 5 questions. I am 3 years old. He 4.")).toEqual([]);
        expect(labels("Act 2 of the play, in Mar 5")).toEqual([]);
    });

    test("keeps a name that is also a word when a chapter follows (a known limit)", () => {
        // "Mark 5 questions" is read as Mark 5. Rare in memory verses, and harmless: it only styles.
        expect(labels("Mark 5 questions")).toEqual(["Mark 5"]);
    });

    test("gives back nothing for no references", () => {
        expect(scriptureReferences("")).toEqual([]);
        expect(scriptureReferences("Faith, hope and love")).toEqual([]);
    });
});
