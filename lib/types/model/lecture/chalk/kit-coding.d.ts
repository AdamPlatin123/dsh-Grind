import { type Material } from './kit-types.js';
/** 正则一个字一个字走：只认字母数字、`.`、`[abc]`、`\d \w`，后面可以跟 `* + ?`。贪心，能往后退。 */
interface Piece {
    readonly text: string;
    readonly fits: (c: string) => boolean;
    readonly least: number;
    readonly most: number;
}
export declare function pieces(pattern: string): Piece[] | undefined;
/** 每一截吃掉几个字。整串要吃完才算对上；对不上就说停在第几截。 */
export declare function regexRun(list: readonly Piece[], text: string): {
    took: number[];
    ok: boolean;
};
export declare const CODING: readonly Material[];
export {};
//# sourceMappingURL=kit-coding.d.ts.map