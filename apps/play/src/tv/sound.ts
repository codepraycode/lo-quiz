// The TV's two sounds (spec §2.3), made by the browser so there are no files to ship.
import { useEffect, useState } from "react";

type Note = { pitch: number; after: number; seconds: number; volume: number };

const TICK: Note[] = [{ pitch: 880, after: 0, seconds: 0.08, volume: 0.15 }];
// C, E, G, one after the other, as the result bars finish growing.
const CHIME: Note[] = [523, 659, 784].map((pitch, i) => ({
    pitch,
    after: 0.8 + i * 0.12,
    seconds: 0.9,
    volume: 0.2,
}));

/** How long before zero the ticking starts. */
const TICKING_S = 5;
export const ticksAt = (secondsLeft: number) => secondsLeft > 0 && secondsLeft <= TICKING_S;

let context: AudioContext | undefined;
function audio(): AudioContext | undefined {
    if (typeof AudioContext === "undefined") return undefined;
    context ??= new AudioContext();
    return context;
}

/** Returns a way to stop it. Silent until the browser allows sound. */
function play(notes: Note[]): () => void {
    const out = audio();
    // Notes queued on a blocked page would all sound at once when it is unblocked.
    if (out?.state !== "running") return () => {};

    const playing = notes.map(({ pitch, after, seconds, volume }) => {
        const start = out.currentTime + after;
        const tone = out.createOscillator();
        const loudness = out.createGain();
        tone.frequency.value = pitch;
        loudness.gain.setValueAtTime(volume, start);
        // Fades out: a tone cut off sharply clicks.
        loudness.gain.exponentialRampToValueAtTime(0.001, start + seconds);
        tone.connect(loudness).connect(out.destination);
        tone.start(start);
        tone.stop(start + seconds);
        return tone;
    });
    return () => {
        for (const tone of playing) tone.stop();
    };
}

/** One tick for each of the last seconds of a countdown. */
export function useTicks(secondsLeft: number, sound: boolean) {
    useEffect(() => {
        if (sound && ticksAt(secondsLeft)) return play(TICK);
    }, [secondsLeft, sound]);
}

/** Once, when the results appear. Not again if sound is switched on or a pause ends. */
export function useChime(wanted: boolean) {
    // biome-ignore lint/correctness/useExhaustiveDependencies: only on appearing.
    useEffect(() => {
        if (wanted) return play(CHIME);
    }, []);
}

/**
 * Browsers keep a page silent until someone clicks it or presses a key. Returns true while
 * sound is wanted and still blocked.
 */
export function useSoundBlocked(wanted: boolean): boolean {
    const [blocked, setBlocked] = useState(false);

    useEffect(() => {
        const out = wanted ? audio() : undefined;
        if (!out) return setBlocked(false);

        const check = () => setBlocked(out.state !== "running");
        const unblock = () => {
            out.resume().then(check, () => {});
        };
        check();
        out.addEventListener("statechange", check);
        window.addEventListener("pointerdown", unblock);
        window.addEventListener("keydown", unblock);
        return () => {
            out.removeEventListener("statechange", check);
            window.removeEventListener("pointerdown", unblock);
            window.removeEventListener("keydown", unblock);
        };
    }, [wanted]);

    return blocked;
}
