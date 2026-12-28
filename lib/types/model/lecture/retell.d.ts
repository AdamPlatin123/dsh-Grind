/**
 * 换你来讲（费曼学习法）：讲给没学过的人听，看哪里讲不清，回去补，再用更简单的话讲一遍。
 * 这里只整理事实：哪几个字讲对了、哪几个字没讲对、漏了什么。不打分，也不替学习者说懂没懂。
 */
import type { Circled, Heard, HeardBack, Lecture, LineMark, Retell } from './types.js';
/** 一遍最多讲这么多段，一段最多这么长。一段是指着同一处说的话。讲给没学过的人听，本来就该短。 */
export declare const TELL_LINES = 12;
export declare const TELL_LENGTH = 400;
/** 留着最近这几遍。 */
export declare const KEEP_ROUNDS = 6;
/** 刚讲完、导师还没听完的那一遍。 */
export declare function openRetell({ retells }: Lecture): Retell | undefined;
export type HeardRetell = Retell & {
    readonly back: HeardBack;
};
/** 导师听完的最近一遍。`before`：只看这一遍之前的。 */
export declare function lastHeard({ retells }: Lecture, before?: number): HeardRetell | undefined;
/** 还没讲清的一处：讲错的、讲得含糊的（`what` 是学习者的原话），和漏掉的。 */
export interface Gap {
    readonly id: string;
    readonly heard: Exclude<Heard, 'right'> | 'missed';
    readonly what: string;
    readonly note: string;
    readonly shown?: Circled | undefined;
}
export declare function gapsOf({ no, lines, back }: Retell): Gap[];
export interface Piece {
    readonly text: string;
    readonly mark?: LineMark | undefined;
}
/** 一句话按标注切开：哪几个字是对的、哪几个字没讲对。整句的标注管剩下的字。 */
export declare function piecesOf(text: string, marks: readonly LineMark[]): Piece[];
/** 写的话里用到了哪几个难词。 */
export declare const hardIn: (text: string, hard: readonly string[]) => string[];
/** 只数事实：几处讲对了，还差几处。 */
export declare const countHeard: (retell: Retell) => {
    readonly right: number;
    readonly left: number;
};
//# sourceMappingURL=retell.d.ts.map