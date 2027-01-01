export declare const NAMED: RegExp;
/** `01_whyparallelism`、`2023_final` 是文件名：光是数字，下面不会再写一个词。`1_A`、`10_2` 才是式子。 */
export declare const NUMBERED: RegExp;
/** 一段里没有英文单词的字，是式子就写成 LaTeX。`sure`：已经看准是式子了，里面没有上下标也算。 */
export declare function formulaOf(body: string, sure?: boolean): string | undefined;
/** 给进来的字里没有 `$`、没有汉字。认不出来返回 undefined。 */
export declare const formulaRun: (run: string) => string | undefined;
/** 英文单词和两头的标点留在外面，剩下的每一截交给 `write`，写得成的包上 $。`cut`：紧挨着切出去的词，多半是一条式子切成了两半。一截都写不成返回 undefined。 */
export declare function splitRun(run: string, write: (body: string, cut: boolean) => string | undefined): string | undefined;
/** 单位和化学式是正体的字，不排成公式：`m/s^2` 写 m/s²，`H_2O` 写 H₂O。 */
export declare const upright: (text: string) => string;
//# sourceMappingURL=stretch.d.ts.map