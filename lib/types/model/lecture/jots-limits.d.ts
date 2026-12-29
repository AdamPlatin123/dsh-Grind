/** 笔记的上限，和怎么改一份笔记，界面和宿主都用。单独一个文件，zod 才不会跟着进浏览器。 */
/** 一笔最多记这么多个数，x 和 y 挨着写。 */
export declare const JOT_DOTS = 800;
/** 打的一段字最多多长。 */
export declare const JOT_TEXT = 1000;
export declare const JOT_COLORS: readonly ["ink", "blue", "red", "green", "amber"];
export type JotColor = (typeof JOT_COLORS)[number];
/** 改过的留在原来的位置，新写的接在后面。 */
export declare function withJots<T extends {
    readonly id: string;
}>(jots: readonly T[], { put, drop }: {
    readonly put: readonly T[];
    readonly drop: readonly string[];
}): T[];
//# sourceMappingURL=jots-limits.d.ts.map