export interface Sentence {
    readonly text: string;
    readonly aloud: string;
}
/** 念出来是什么。 */
export declare function aloudOf(say: string, zh?: boolean): string;
/** 字幕上怎么写。里面有代码的不动。 */
export declare const shownOf: (say: string, zh?: boolean) => string;
/** 按句切开，每句两个样子。公式里的小数点、逗号不断句。 */
export declare function linesOf(say: string): Sentence[];
/** 模型在 JSON 里少写一个反斜杠，`\\times` 就成了制表符加 imes。说的话里不会有这些字符，还原回去。 */
export declare const mended: (say: string) => string;
/** 说的话里公式写没写好。`check` 试排一条公式，排不出来就说原因。 */
export declare function sayProblem(say: string, check: (tex: string) => string | null, name?: string): string | null;
/** 改不好的时候，只留能显示的。 */
export declare const plainSay: (say: string, check: (tex: string) => string | null) => string;
//# sourceMappingURL=said.d.ts.map