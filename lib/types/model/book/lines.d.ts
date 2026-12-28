import type { PageLine } from './types.js';
/** 一截字：`x` 从左边算，`base` 是字脚离页顶多远，`size` 是字号。都是原来的长度。 */
export interface Piece {
    readonly text: string;
    readonly x: number;
    readonly base: number;
    readonly w: number;
    readonly size: number;
}
/** 有的 PDF 里汉字是偏旁那一套编码，连写的 ﬁ 也是一个字，换成平常的写法。别的字不动。 */
export declare const plainChars: (text: string) => string;
export declare function linesOf(pieces: readonly Piece[], width: number, height: number): PageLine[];
//# sourceMappingURL=lines.d.ts.map