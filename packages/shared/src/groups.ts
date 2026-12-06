/**
 * Auto assignment (spec §2.4): the group with the fewest members; ties go to the lowest index.
 * `memberCounts[i]` is how many participants group `i` has now. Returns the chosen index.
 */
export function autoAssignGroup(memberCounts: readonly number[]): number {
    if (memberCounts.length === 0) throw new Error("There are no groups to assign to");
    return memberCounts.indexOf(Math.min(...memberCounts));
}
