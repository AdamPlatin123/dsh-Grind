/**
 * 照着题号，把卷子切成一道道题。全是纯函数，只在宿主端用。
 *
 * - 题号要按顺序来：12 后面找 13。材料里自己列的 1、2、3 不会当成新的一题。
 * - 每个大题重新从 1 编号的、一直往下编的、大题自己就是一题的，都认。
 * - 参考答案后面的不要；一份文件里装订着好几年的，按标题分开。
 * - 横着的卷子分左右几栏，先读完一栏再读下一栏。
 * - 照着图认、又对不准位置的那几页，不剪，整页摆出来。
 */
import type { FoundExam } from './exam.js';
import type { BookPage, PageLine } from './types.js';
/** 比这厚的多半是课本，不去认题。 */
export declare const MOST_PAGES = 240;
export type InkBox = readonly [x0: number, y0: number, x1: number, y1: number];
export interface Column {
    readonly from: number;
    readonly to: number;
}
export interface Row {
    readonly page: number;
    readonly line: number;
    readonly col: number;
    readonly box: Column;
    readonly x: number;
    readonly right: number;
    readonly y: number;
    readonly low: number;
    readonly text: string;
    readonly edge: boolean; /** 这一行、这一整页，不知道印在哪。 */
    readonly loose: 'line' | 'page' | undefined;
}
/** 每一页的页眉到哪为止，没有就是 0。量墨迹时从它下面开始。 */
export declare function headerBottoms(pages: readonly BookPage[]): number[];
/** 照着图认出来的字没有先后，按读的顺序排好：分栏的先读完一栏，再从上到下、从左到右。 */
export declare const readingOrder: (lines: readonly PageLine[]) => PageLine[];
/** 按读的顺序排好的一行行。`trim`：页眉页脚不要。`seam`：两栏之间的缝多半在哪，论文的第一页要靠它。 */
export declare function rowsOf(pages: readonly BookPage[], trim?: boolean, seam?: number): Row[];
/** `extra`：导师指出来的、程序没认出来的几题从哪一行开始。`inkPages`：可选的每页非白墨迹框。 */
export declare function splitExam(pages: readonly BookPage[], name: string, extra?: readonly (readonly [page: number, line: number])[], inkPages?: readonly (readonly InkBox[])[]): FoundExam;
//# sourceMappingURL=split.d.ts.map