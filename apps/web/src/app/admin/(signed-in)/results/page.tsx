import { requireAdmin } from "@/lib/admin";
import { UploadForm } from "./UploadForm";

export default async function ResultsPage() {
    await requireAdmin();

    return (
        <section className="space-y-4">
            <h1 className="font-display text-2xl font-bold">Upload results</h1>
            <p className="opacity-70">
                A laptop sends its results by itself when it has internet. If it can't, press{" "}
                <strong>Save as a file</strong> on its host screen and upload that file here.
            </p>
            <p className="opacity-70">
                The file holds names and phone numbers. Delete your copies once it's received.
            </p>
            <UploadForm />
        </section>
    );
}
