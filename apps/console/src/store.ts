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

/** A finished game waiting for the cloud (spec §7.2, the `submission` table). */
export type Submission = {
    sessionId: string;
    title: string;
    date: string;
    /** The results record, as it will be sent. */
    record: string;
    attempts: number;
    problem: string | null;
    /** Sending it again as it is won't help. */
    refused: boolean;
};

export type Submissions = {
    add(submission: Pick<Submission, "sessionId" | "title" | "date" | "record">): void;
    /** Oldest first. */
    list(): Submission[];
    failed(sessionId: string, problem: string, refused: boolean): void;
    retryRefused(): void;
    remove(sessionId: string): void;
};

export function memorySubmissions(): Submissions {
    const waiting = new Map<string, Submission>();
    return {
        add: (submission) => {
            waiting.set(submission.sessionId, {
                ...submission,
                attempts: 0,
                problem: null,
                refused: false,
            });
        },
        list: () => [...waiting.values()],
        failed: (sessionId, problem, refused) => {
            const found = waiting.get(sessionId);
            if (found) {
                const attempts = found.attempts + 1;
                waiting.set(sessionId, { ...found, attempts, problem, refused });
            }
        },
        retryRefused: () => {
            for (const [id, found] of waiting) waiting.set(id, { ...found, refused: false });
        },
        remove: (sessionId) => {
            waiting.delete(sessionId);
        },
    };
}

/** Earlier games on this laptop (spec §7.2, the `archive` table). */
export type OldGames = {
    /** Deletes this session's game, if it is there. */
    forget(sessionId: string): void;
    /** How many have no results waiting to be sent. */
    count(): number;
    /** Deletes those. */
    deleteAll(): void;
};

/** Nothing is kept without a database. */
export const noOldGames: OldGames = {
    forget: () => {},
    count: () => 0,
    deleteAll: () => {},
};
