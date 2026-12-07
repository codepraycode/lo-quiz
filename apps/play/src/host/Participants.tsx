import { INSET } from "@lo-quiz/ui";
import { strings } from "../strings";
import { canChange, type Session } from "./controls";
import { BUTTON, FIELD, PANEL, type Run } from "./ui";

/** Name, group and the end of the phone number: never anyone's answers or score. */
export function Participants({ state, run }: { state: Session; run: Run }) {
    const text = strings.dashboard;
    const locked = !canChange(state);

    return (
        <section className={`${PANEL} space-y-3`}>
            <h2 className="font-display text-lg font-bold">
                {text.participants} ({state.participants.length})
            </h2>
            {locked && state.screen !== "ended" && (
                <p className="text-sm text-mist">{text.changeLater}</p>
            )}
            <ul className="max-h-[70vh] space-y-2 overflow-y-auto">
                {state.participants.map((person) => (
                    <li key={person.id} className={`${INSET} space-y-2 p-3`}>
                        <p className="flex justify-between gap-2">
                            <span className="min-w-0 break-words">{person.fullName}</span>
                            <span className="shrink-0 text-sm text-mist">••{person.phoneEnd}</span>
                        </p>
                        <div className="flex gap-2">
                            <select
                                className={`${FIELD} min-w-0 flex-1`}
                                aria-label={text.groupOf(person.fullName)}
                                disabled={locked}
                                value={person.groupIndex ?? ""}
                                onChange={(e) =>
                                    run("host:moveParticipant", {
                                        participantId: person.id,
                                        groupIndex: Number(e.target.value),
                                    })
                                }
                            >
                                {person.groupIndex === null && (
                                    <option value="">{text.noGroup}</option>
                                )}
                                {state.settings.groupNames.map((name, index) => (
                                    <option key={name} value={index}>
                                        {name}
                                    </option>
                                ))}
                            </select>
                            <button
                                type="button"
                                className={BUTTON}
                                aria-label={text.removeNamed(person.fullName)}
                                disabled={locked}
                                onClick={() => {
                                    if (!window.confirm(text.confirmRemove(person.fullName)))
                                        return;
                                    run("host:removeParticipant", { participantId: person.id });
                                }}
                            >
                                {text.remove}
                            </button>
                        </div>
                    </li>
                ))}
            </ul>
        </section>
    );
}
