/**
 * 一行「公式」其实是程序：`MOV R0, #0`、`for i in range(10):`、`sum = sum + i;`。
 *
 * 推导板书的每一行都按公式排。公式不认空格，字母还会斜过来，`R1` 会当成电阻 R₁，程序就成了「MOVR₁,#2」。
 * 认出来的照原样写，字母一样宽，空格留着。只认看得准的，正经公式一条也不能认错。
 */
/** 是程序，就给回照原样写的那一行；是公式就是空的。 */
export declare function codeLine(source: string): string | undefined;
/** 几行排在一起的：一半以上是程序，夹在中间的 `sum = 0` 也是程序，别一行斜一行正。 */
export declare function codeLines(sources: readonly string[]): (string | undefined)[];
//# sourceMappingURL=code-line.d.ts.map