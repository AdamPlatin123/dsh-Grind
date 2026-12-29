/** 给进来的字里没有 `$`、没有汉字。认不出来返回 undefined。 */
export declare function formulaRun(run: string): string | undefined;
/** 单位和化学式是正体的字，不排成公式：`m/s^2` 写 m/s²，`H_2O` 写 H₂O。 */
export declare const upright: (text: string) => string;
//# sourceMappingURL=stretch.d.ts.map