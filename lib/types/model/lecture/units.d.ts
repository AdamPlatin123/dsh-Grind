/** 念成话的单位两头做个记号，前面的数要跟着一起换。`numbers.ts` 换完就去掉。 */
export declare const OPEN: string, CLOSE: string;
/** 一句中文里，写在公式外面的单位。公式里的由 `unitsInTex` 换。 */
export declare const unitsInText: (say: string) => string;
/** 公式里的单位换成 `\text{毫摩尔}`。下标里的不动：`v_{\text{cm}}` 是质心的速度。 */
export declare function unitsInTex(tex: string): string;
//# sourceMappingURL=units.d.ts.map