import { Collapsible } from "@lo-quiz/ui";
import { strings } from "../strings";
import { canChange, controlsFor, type Session } from "./controls";
import { LiveView } from "./LiveView";
import { Participants } from "./Participants";
import { SettingsForm } from "./SettingsForm";
import { BUTTON, PRIMARY, type Run } from "./ui";

type Props = { state: Session; clockOffset: number; busy: boolean; run: Run };

/**
 * A game in progress. On a laptop: the controls on top, then the game on the left with the
 * participants on the right (their list scrolls inside its own box), then the settings across the
 * full width underneath. On a phone each of the three is a panel that opens and closes as needed.
 */
export function DashboardView({ state, clockOffset, busy, run }: Props) {
    const text = strings.dashboard;
    const paused = "paused" in state && state.paused;
    const lobby = state.screen === "lobby";

    return (
        <div className="space-y-4">
            <div className="sticky top-0 z-10 flex items-center gap-2 overflow-x-auto rounded-2xl border border-ink/10 bg-paper/85 p-2 sm:flex-wrap shadow-card backdrop-blur">
                {controlsFor(state).map((control) => (
                    <button
                        key={control.event}
                        type="button"
                        className={`shrink-0 whitespace-nowrap ${control.primary ? PRIMARY : BUTTON}`}
                        disabled={busy || control.disabled}
                        onClick={() => {
                            if (control.confirm && !window.confirm(control.confirm)) return;
                            run(control.event);
                        }}
                    >
                        {control.label}
                    </button>
                ))}
                {paused && <span className="px-2 font-bold text-goldink">{strings.paused}</span>}
            </div>

            <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
                <Collapsible title={text.gameSetup} defaultOpen>
                    <LiveView state={state} clockOffset={clockOffset} run={run} />
                </Collapsible>
                <Collapsible title={text.participants} hint={state.participants.length}>
                    <Participants state={state} run={run} />
                </Collapsible>
            </div>

            {state.screen !== "ended" && (
                <Collapsible title={text.settings}>
                    <SettingsForm
                        // Starts again from what the console has, whenever that changes.
                        key={JSON.stringify(state.settings)}
                        settings={state.settings}
                        groupLimits={state.groupLimits}
                        started={!lobby}
                        disabled={busy || !canChange(state)}
                        run={run}
                    />
                </Collapsible>
            )}
        </div>
    );
}
