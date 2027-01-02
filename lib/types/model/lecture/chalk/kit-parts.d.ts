import type { Input } from './kit-types.js';
import type { Field, Part } from './types.js';
export declare const p: (kind: string, id: string, fields: Record<string, Field | undefined>) => Part;
/** 算式里的 x 换成别的写法，好画出 f(3)、f(a+h)。 */
export declare const swap: (source: string, to: string, name?: string) => string;
export declare const fnOf: (source: string, name?: string) => (x: number) => number;
/** 坐标轴的范围取整到几档，拖的时候不会一直缩放。 */
export declare const roomy: (n: number) => number;
export declare const num: (value: number, min: number, max: number, label: readonly [string, string], more?: Partial<Input>) => Input;
/** 算出来的数写进图里以前去掉尾巴上的误差。 */
export declare const neat: (n: number) => number;
/** 只在第 k 步看得见，最后一步留着。 */
export declare const during: (k: number, last: number) => {
    show: number;
    hide?: number;
};
/** 算好的一串点连成线。 */
export declare const through: (pts: readonly (readonly [number, number])[]) => string[];
/** 写进字里的数：负号用真正的减号。 */
export declare const said: (v: number | string) => string;
/** 一串字里最宽的有多宽，按图上的格子算。 */
export declare const wordWide: (names: readonly string[]) => number;
/** `"1 2 3"` 一行写成一串数。 */
export declare const rowOf: (text: string) => number[];
export declare const range: (n: number, from?: number) => number[];
/** 图下面跟着步子换的那一句。最后一步的留着。 */
export declare const line: (k: number, x: number, y: number, text: string, last?: boolean) => Part;
/** 选对的那一项排在第几，几个选项从小到大摆，看不出哪个是对的。 */
export declare const among: (right: string, others: readonly string[]) => {
    is: number;
    options: string[];
};
//# sourceMappingURL=kit-parts.d.ts.map