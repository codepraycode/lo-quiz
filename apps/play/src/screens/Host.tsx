import { button, EYEBROW, Wordmark } from "@lo-quiz/ui";
import { useCallback, useState } from "react";
import "@lo-quiz/ui/fonts";
import { Dashboard } from "../host/Dashboard";
import { readPin, savePin } from "../host/pin-store";
import { SetPin } from "../host/SetPin";
import { PinForm } from "../host/SignIn";
import { Logos } from "../Logos";
import { strings } from "../strings";

// The console decides for itself; this only chooses whether to offer the button.
const onLaptop = () => ["localhost", "127.0.0.1", "[::1]"].includes(window.location.hostname);

export default function Host() {
    const [pin, setPin] = useState(readPin);
    const [why, setWhy] = useState<string | null>(null);
    const [settingPin, setSettingPin] = useState(false);
    const text = strings.dashboard;

    const signOut = useCallback((reason: string | null) => {
        savePin(null);
        setPin(null);
        setWhy(reason);
    }, []);

    if (pin !== null) return <Dashboard key={pin} pin={pin} onSignOut={signOut} />;

    const enter = (chosen: string) => {
        setWhy(null);
        setSettingPin(false);
        setPin(chosen);
    };
    const problem = why === null ? null : ((text.errors as Record<string, string>)[why] ?? null);

    return (
        <main className="flex min-h-screen flex-col items-center justify-center gap-8 bg-wash bg-fixed p-4 text-center font-body">
            <div className="space-y-3">
                <Logos size="md" className="justify-center" />
                <Wordmark className="text-4xl" />
                <p className={EYEBROW}>{text.title}</p>
            </div>
            {settingPin ? (
                <SetPin onSet={enter} />
            ) : (
                <PinForm
                    title={text.enterPin}
                    button={text.signIn}
                    problem={problem}
                    onPin={enter}
                />
            )}
            {onLaptop() && (
                <button
                    type="button"
                    className={button("ghost", "sm")}
                    onClick={() => setSettingPin(!settingPin)}
                >
                    {settingPin ? text.havePin : text.setNewPin}
                </button>
            )}
        </main>
    );
}
