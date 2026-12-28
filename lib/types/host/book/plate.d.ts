/**
 * 扫描的书、手机拍的照片，一页就是贴着的一张图，或者拼起来的几条。直接把图拿出来拼好，不用请别的程序画：
 * 哪种电脑都一样，书再厚也只碰这一页。
 *
 * 这一页上还有别的东西（看得见的字、线、只露一块的图），就说没拼全，先交给 DSH 的文档工具去画。
 */
import type { OPS } from 'pdfjs-dist/legacy/build/pdf.mjs';
export type Matrix = readonly [a: number, b: number, c: number, d: number, e: number, f: number];
/** pdf.js 解出来的图。`kind`：1 是一个点一位的黑白，2 是红绿蓝，3 多一格透明。 */
export interface Picture {
    readonly width: number;
    readonly height: number;
    readonly kind: number;
    readonly data: ArrayLike<number>;
}
/** `at`：图的一整张（一乘一的方块，左下角是原点）落在纸上哪里。有 `ink` 的是蒙版：是 0 的点涂这个颜色，别的透明。 */
export interface Pasted {
    readonly picture: Picture;
    readonly at: Matrix;
    readonly ink?: readonly number[] | undefined;
}
/** `whole`：这一页就这些，没有漏掉别的。 */
export interface Found {
    readonly pasted: Pasted[];
    readonly whole: boolean;
}
export interface Drawing {
    readonly fnArray: readonly number[];
    readonly argsArray: readonly unknown[];
}
export interface Paper {
    readonly w: number;
    readonly h: number; /** 从 PDF 的坐标到纸上的点。 */
    readonly at: Matrix;
}
/** 这一页上贴着哪些图、各在哪。 */
export declare function pastedOn({ fnArray, argsArray }: Drawing, { w, h, at: base }: Paper, ops: typeof OPS, pictureOf: (id: string) => Promise<Picture | null>): Promise<Found>;
/** 有一张图差不多占满了这一页：那就是扫描的，别的都是后来加上去的。 */
export declare const scanned: (pasted: readonly Pasted[], { w, h }: Pick<Paper, "w" | "h">) => boolean;
/** 照位置贴到白纸上，存成 PNG。图比纸上的点密，就取几个点的平均，小字不断笔画。 */
export declare function plateOf(pasted: readonly Pasted[], { w, h }: Pick<Paper, 'w' | 'h'>): Buffer;
//# sourceMappingURL=plate.d.ts.map