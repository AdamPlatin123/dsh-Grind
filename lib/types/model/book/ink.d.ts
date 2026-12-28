/**
 * 在一页的图上量出字印在哪：一行一行的，每行分成几截。只看墨，不认字。纯函数。
 *
 * - 字写的是什么由模型照着图认；模型报的位置靠不住，所以位置在这里自己量，再由 `align.ts` 把两边对上。
 * - 纸有阴影、发灰都行：每一小块先看纸有多亮，比纸暗一截的才算墨。
 * - 图、表格的线、大块的黑不算字。
 */
/** 一页的明暗。0 是黑，255 是白，一行接一行。 */
export interface Gray {
    readonly w: number;
    readonly h: number;
    readonly light: Uint8Array;
}
/** 一截墨，按整页宽高的几分之几记。 */
export interface InkPart {
    readonly x: number;
    readonly w: number;
}
/** 一行字。`parts`：隔得开的几截，从左到右。`size`：这一行的字大约多高，按页宽的几分之几记。 */
export interface InkRow {
    readonly y: number;
    readonly h: number;
    readonly parts: readonly InkPart[];
    readonly size: number;
}
/** 这一页的字印在哪几行，按读的顺序。 */
export declare function inkRows(gray: Gray): InkRow[];
//# sourceMappingURL=ink.d.ts.map