/** Group cards get smaller as groups are added, so up to 20 fit. */
export function cardLayout(count: number) {
    if (count <= 4) return { cols: "grid-cols-2", count: "text-[104px]", name: "text-[40px]" };
    if (count <= 6) return { cols: "grid-cols-3", count: "text-[88px]", name: "text-[36px]" };
    if (count <= 9) return { cols: "grid-cols-3", count: "text-[72px]", name: "text-[34px]" };
    if (count <= 12) return { cols: "grid-cols-4", count: "text-[64px]", name: "text-[30px]" };
    return { cols: "grid-cols-5", count: "text-[52px]", name: "text-[26px]" };
}
