import { z } from "zod";
import { cleanText, fits } from "./text";

export const ASSIGNMENT_MODES = ["auto", "self_select"] as const;
export const REVEAL_MODES = ["answer_and_stats", "stats_only"] as const;
export const ADVANCE_MODES = ["autopilot", "manual"] as const;

export const SESSION_LIMITS = {
    groupNameLength: 24,
    minAutopilotDelayS: 3,
    maxAutopilotDelayS: 60,
    maxGetReadyS: 5,
} as const;

/** How many groups an exercise allows unless it says otherwise. */
export const DEFAULT_GROUP_LIMITS = { min: 2, max: 20 } as const;
export type GroupLimits = { min: number; max: number };

const PREFERRED_GROUP_COUNT = 5;

/** "Group A", "Group B", … then "Group AA" after Z. `index` counts from 0. */
export function defaultGroupName(index: number): string {
    let letters = "";
    for (let n = index; n >= 0; n = Math.floor(n / 26) - 1) {
        letters = String.fromCharCode(65 + (n % 26)) + letters;
    }
    return `Group ${letters}`;
}

// May be left blank: the group then gets its default name.
const groupName = cleanText
    .transform((name) => name.replace(/\s+/g, " "))
    .pipe(z.string().refine(fits(SESSION_LIMITS.groupNameLength), "Group name is too long"));

/**
 * The game dashboard's settings (spec §2.3). The allowed group count comes from the exercise.
 * Parsing `{}` gives the defaults. The host PIN is deliberately not in here.
 */
export function sessionSettingsSchema(limits: GroupLimits = DEFAULT_GROUP_LIMITS) {
    const defaultCount = Math.min(Math.max(PREFERRED_GROUP_COUNT, limits.min), limits.max);

    return z
        .object({
            groupCount: z.int().min(limits.min).max(limits.max).default(defaultCount),
            groupNames: z.array(groupName).default([]),
            assignmentMode: z.enum(ASSIGNMENT_MODES).default("auto"),
            revealMode: z.enum(REVEAL_MODES).default("answer_and_stats"),
            advanceMode: z.enum(ADVANCE_MODES).default("autopilot"),
            autopilotDelayS: z
                .int()
                .min(SESSION_LIMITS.minAutopilotDelayS)
                .max(SESSION_LIMITS.maxAutopilotDelayS)
                .default(8),
            getReadyS: z.int().min(0).max(SESSION_LIMITS.maxGetReadyS).default(3),
            lateJoining: z.boolean().default(true),
            tvSound: z.boolean().default(false),
        })
        .transform((settings, ctx) => {
            const fail = (message: string) => {
                ctx.addIssue({ code: "custom", path: ["groupNames"], message });
                return z.NEVER;
            };
            if (settings.groupNames.length > settings.groupCount) {
                return fail("There are more names than groups");
            }

            // One name per group, in order.
            const groupNames = Array.from(
                { length: settings.groupCount },
                (_, index) => settings.groupNames[index] || defaultGroupName(index),
            );
            if (new Set(groupNames.map((name) => name.toLowerCase())).size < groupNames.length) {
                return fail("Two groups have the same name");
            }
            return { ...settings, groupNames };
        });
}
export type SessionSettings = z.infer<ReturnType<typeof sessionSettingsSchema>>;

/** 4–6 digits (spec §2.3). A string, so a leading zero is kept. */
export const hostPinSchema = z.string().regex(/^\d{4,6}$/, "The PIN is 4–6 digits");
