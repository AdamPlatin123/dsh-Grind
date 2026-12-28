/**
 * 函数图像用的小算式解析器：只认数字、x、四则运算、乘方、括号和一张固定的函数表。
 * 自己逐字符解析，不用 eval / Function，所以模型写什么都不会被当成代码执行。
 */
export type Fn = (x: number) => number;
export declare function compileExpr(source: string): Fn;
//# sourceMappingURL=expr.d.ts.map