/** Small values the console remembers (spec §7.2, the `setting` table). */
export type Settings = {
    get(key: string): string | null;
    set(key: string, value: string): void;
};

export function memorySettings(): Settings {
    const values = new Map<string, string>();
    return {
        get: (key) => values.get(key) ?? null,
        set: (key, value) => {
            values.set(key, value);
        },
    };
}
