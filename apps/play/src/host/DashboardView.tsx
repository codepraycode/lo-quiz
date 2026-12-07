import { strings } from "../strings";
import { canChange, controlsFor, type Session } from "./controls";
import { LiveView } from "./LiveView";
import { Participants } from "./Participants";
import { SettingsForm } from "./SettingsForm";
import { BUTTON, PANEL, PRIMARY, type Run } from "./ui";

type Props = { state: Session; clockOffset: number; busy: boolean; run: Run };

/**
 * A game in progress. A phone gets one column; a laptop two (the game, then settings over
 * participants); a wide screen three, so nothing needs scrolling past something else.
 */
export function DashboardView({ state, clockOffset, busy, run }: Props) {
    const text = strings.dashboard;
    const paused = "paused" in state && state.paused;

    return (
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] xl:grid-cols-[minmax(0,7fr)_minmax(0,8fr)_minmax(0,5fr)]">
            <div className="space-y-4 lg:row-span-2 xl:row-span-1">
                <div className="sticky top-0 z-10 flex flex-wrap items-center gap-2 rounded-2xl border border-ink/10 bg-paper/85 p-2 shadow-card backdrop-blur">
                    {controlsFor(state).map((control) => (
                        <button
                            key={control.event}
                            type="button"
                            className={control.primary ? PRIMARY : BUTTON}
                            disabled={busy || control.disabled}
                            onClick={() => {
                                if (control.confirm && !window.confirm(control.confirm)) return;
                                run(control.event);
                            }}
                        >
                            {control.label}
                        </button>
                    ))}
                    {paused && (
                        <span className="px-2 font-bold text-goldink">{strings.paused}</span>
                    )}
                </div>
                <LiveView state={state} clockOffset={clockOffset} run={run} />
            </div>
            {state.screen !== "ended" && (
                <details className={PANEL} open={state.screen === "lobby"}>
                    <summary className="cursor-pointer font-display text-lg font-bold">
                        {text.settings}
                    </summary>
                    <div className="pt-3">
                        <SettingsForm
                            // Starts again from what the console has, whenever that changes.
                            key={JSON.stringify(state.settings)}
                            settings={state.settings}
                            groupLimits={state.groupLimits}
                            started={state.screen !== "lobby"}
                            disabled={busy || !canChange(state)}
                            run={run}
                        />
                    </div>
                </details>
            )}
            <Participants state={state} run={run} />
        </div>
    );
}
