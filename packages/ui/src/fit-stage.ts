export const STAGE = { width: 1920, height: 1080 } as const;

/** The largest scale at which the whole stage fits in the window. */
export function fitScale(width: number, height: number): number {
    return Math.min(width / STAGE.width, height / STAGE.height);
}
