"use client";

import { button } from "@lo-quiz/ui";
import { useState } from "react";
import { shrinkImage } from "@/lib/shrink-image";

type Props = {
    hasPicture: boolean;
    /** A shrunk copy of the file chosen, or null to take the picture away. */
    onChange: (picture: Blob | null) => void;
    /** While true, the question shouldn't be saved: the copy isn't ready. */
    onBusy: (busy: boolean) => void;
};

/** Choosing a question's picture. It is only uploaded when the question is saved. */
export function PictureField({ hasPicture, onChange, onBusy }: Props) {
    const [problem, setProblem] = useState<string | null>(null);

    async function choose(input: HTMLInputElement) {
        const file = input.files?.[0];
        // Cleared, so choosing the same file again is noticed.
        input.value = "";
        if (!file) return;
        setProblem(null);
        onBusy(true);
        const copy = await shrinkImage(file);
        onBusy(false);
        if (copy) onChange(copy);
        else setProblem("Couldn't read that picture. Use a JPG, PNG or WebP.");
    }

    return (
        <div className="space-y-2 sm:col-span-2">
            <label htmlFor="picture" className="block">
                {hasPicture ? "Change the picture" : "Picture (optional)"}
            </label>
            <div className="flex flex-wrap items-center gap-3">
                <input
                    id="picture"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="text-sm text-mist file:mr-3 file:cursor-pointer file:rounded-xl file:border file:border-white/10 file:bg-white/[0.07] file:px-3 file:py-2 file:font-semibold file:text-white hover:file:bg-white/[0.12]"
                    onChange={(event) => choose(event.target)}
                />
                {hasPicture && (
                    <button
                        type="button"
                        className={button("soft", "sm")}
                        onClick={() => onChange(null)}
                    >
                        Remove picture
                    </button>
                )}
            </div>
            {problem && (
                <p role="alert" className="text-coral">
                    {problem}
                </p>
            )}
        </div>
    );
}
