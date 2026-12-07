// Transcripts as PDFs. Server code only.
import { join } from "node:path";
import { Document, Font, Page, renderToBuffer, StyleSheet, Text, View } from "@react-pdf/renderer";
import type { ReactNode } from "react";
import { type StudentTranscript, showPercentage, type Transcript } from "./transcript";

// The PDF's built-in fonts can't draw letters such as Ọ and ẹ.
const font = (file: string) => join(process.cwd(), "fonts", file);
Font.register({
    family: "Noto Sans",
    fonts: [
        { src: font("NotoSans-Regular.ttf") },
        { src: font("NotoSans-Bold.ttf"), fontWeight: "bold" },
    ],
});
// Never split a name or a word with a hyphen.
Font.registerHyphenationCallback((word) => [word]);

const styles = StyleSheet.create({
    page: { fontFamily: "Noto Sans", fontSize: 10, padding: 36, paddingBottom: 48 },
    small: { color: "#555", fontSize: 9 },
    title: { fontSize: 18, fontWeight: "bold", marginVertical: 4 },
    heading: { fontSize: 12, fontWeight: "bold", marginTop: 14, marginBottom: 4 },
    row: { flexDirection: "row", borderBottom: "0.5pt solid #ccc", paddingVertical: 3 },
    head: { fontWeight: "bold", borderBottom: "1pt solid #000" },
    question: { borderBottom: "0.5pt solid #ccc", paddingVertical: 6 },
    bold: { fontWeight: "bold" },
    footer: { position: "absolute", bottom: 24, left: 36, right: 36, textAlign: "right" },
});

type Column = { title: string; width: string; right?: boolean };

const PEOPLE: Column[] = [
    { title: "Pos.", width: "7%" },
    { title: "Name", width: "34%" },
    { title: "Phone", width: "21%" },
    { title: "Group", width: "18%" },
    { title: "Score", width: "9%", right: true },
    { title: "%", width: "11%", right: true },
];
const GROUPS: Column[] = [
    { title: "Pos.", width: "7%" },
    { title: "Group", width: "34%" },
    { title: "Total", width: "21%" },
];

function Row({ columns, cells, head }: { columns: Column[]; cells: string[]; head?: boolean }) {
    return (
        // A row is never split across two pages.
        <View style={[styles.row, head ? styles.head : {}]} wrap={false}>
            {columns.map((column, i) => (
                <Text
                    key={column.title}
                    style={{
                        width: column.width,
                        paddingRight: 4,
                        textAlign: column.right ? "right" : "left",
                    }}
                >
                    {cells[i]}
                </Text>
            ))}
        </View>
    );
}

const titles = (columns: Column[]) => columns.map((column) => column.title);

type Heading = Pick<Transcript, "churchName" | "title" | "details">;

/** The A4 page every transcript uses: the exercise on top, page numbers below. */
function Sheet(props: Heading & { kind: string; children: ReactNode }) {
    const { churchName, title, details, kind, children } = props;
    return (
        <Document title={`${title} · Lo! Quiz ${kind}`}>
            <Page size="A4" style={styles.page}>
                <Text style={styles.small}>
                    {[churchName, `Lo! Quiz ${kind}`].filter(Boolean).join(" · ")}
                </Text>
                <Text style={styles.title}>{title}</Text>
                {details.map(([label, value]) => (
                    <Text key={label}>
                        {label}: {value}
                    </Text>
                ))}
                {children}
                <Text
                    fixed
                    style={[styles.small, styles.footer]}
                    render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`}
                />
            </Page>
        </Document>
    );
}

function GeneralDocument({ transcript }: { transcript: Transcript }) {
    const { best, classAverage, participants, groups } = transcript;
    return (
        <Sheet {...transcript} kind="general transcript">
            <Text style={styles.heading}>Summary</Text>
            <Text>Best student(s): {best.join(", ") || "—"}</Text>
            <Text>Class average: {showPercentage(classAverage)}</Text>

            <Text style={styles.heading} minPresenceAhead={60}>
                Participants ({participants.length})
            </Text>
            {/* Fixed inside the table: repeated on each page it runs onto. */}
            <View>
                <View fixed>
                    <Row columns={PEOPLE} cells={titles(PEOPLE)} head />
                </View>
                {participants.map((p) => (
                    <Row
                        key={p.phone}
                        columns={PEOPLE}
                        cells={[
                            p.position === null ? "—" : String(p.position),
                            p.name,
                            p.phone,
                            p.group,
                            `${p.correct}/${p.eligible}`,
                            showPercentage(p.percentage),
                        ]}
                    />
                ))}
            </View>

            <View wrap={false}>
                <Text style={styles.heading}>Group results</Text>
                <Row columns={GROUPS} cells={titles(GROUPS)} head />
                {groups.map((g) => (
                    <Row
                        key={g.name}
                        columns={GROUPS}
                        cells={[String(g.position), g.name, g.total]}
                    />
                ))}
            </View>
        </Sheet>
    );
}

function StudentDocument({ transcript }: { transcript: StudentTranscript }) {
    const { name, phone, group, correct, eligible, percentage, position, questions } = transcript;
    return (
        <Sheet {...transcript} kind="individual transcript">
            <Text style={styles.heading}>{name}</Text>
            <Text>Phone: {phone}</Text>
            <Text>Group: {group || "—"}</Text>
            <Text>
                Score: {correct}/{eligible} ({showPercentage(percentage)})
            </Text>
            <Text>Position: {position ?? "—"}</Text>

            <Text style={styles.heading} minPresenceAhead={60}>
                Questions
            </Text>
            {questions.length === 0 && <Text>No scored question was open to this student.</Text>}
            {questions.map((question) => (
                // A question and its answers stay on one page.
                <View key={question.number} style={styles.question} wrap={false}>
                    <Text style={styles.bold}>
                        {question.number}. {question.prompt}
                    </Text>
                    <Text>Their answer: {question.answer}</Text>
                    <Text>Correct answer: {question.correctAnswer}</Text>
                    {/* In words, so it reads the same printed in black and white. */}
                    <Text style={styles.bold}>{question.right ? "Right" : "Wrong"}</Text>
                </View>
            ))}
        </Sheet>
    );
}

export const transcriptPdf = (transcript: Transcript) =>
    renderToBuffer(<GeneralDocument transcript={transcript} />);

export const individualPdf = (transcript: StudentTranscript) =>
    renderToBuffer(<StudentDocument transcript={transcript} />);
