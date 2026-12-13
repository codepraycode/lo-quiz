import { INSET } from "@lo-quiz/ui";
import { strings } from "../strings";

type Props = { agreed: boolean; onChange: (agreed: boolean) => void };

/**
 * The host's side of the terms, ticked before a lobby can be opened. Nothing is saved or sent.
 * The points are written out here because the laptop may have no internet.
 */
export function HostAgreement({ agreed, onChange }: Props) {
    const text = strings.dashboard;
    return (
        <div className={`${INSET} space-y-2 p-3`}>
            <p className="text-sm font-semibold">{text.agreeIntro}</p>
            <ul className="list-disc space-y-1.5 pl-5 text-sm leading-snug text-mist">
                {text.agreePoints.map((point) => (
                    <li key={point}>{point}</li>
                ))}
            </ul>
            <label className="flex cursor-pointer items-start gap-3 pt-1 font-semibold">
                <input
                    type="checkbox"
                    name="hostAgree"
                    className="mt-0.5 h-6 w-6 shrink-0 accent-royal"
                    checked={agreed}
                    onChange={(e) => onChange(e.target.checked)}
                />
                <span>{text.agreeLabel}</span>
            </label>
        </div>
    );
}
