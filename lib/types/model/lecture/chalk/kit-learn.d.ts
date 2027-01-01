import { type Material } from './kit-types.js';
/** 最小二乘多项式：先把 x 缩到 −1 到 1，再解正规方程。返回算值的函数。 */
export declare function polyFit(x: readonly number[], y: readonly number[], degree: number): (v: number) => number;
/** 正例比反例分高的比例，就是 ROC 下面的面积。 */
export declare const aucOf: (yes: readonly number[], no: readonly number[]) => number;
export declare const impurity: (counts: readonly number[], how: string) => number;
export declare const LEARN: readonly Material[];
//# sourceMappingURL=kit-learn.d.ts.map