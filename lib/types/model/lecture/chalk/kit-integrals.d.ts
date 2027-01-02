import { type Material } from './kit-types.js';
/** 四阶龙格库塔，往两边走，跑出框就停。 */
export declare const solve: (f: (x: number, y: number) => number, x0: number, y0: number, [a, b]: readonly [number, number], [lo, hi]: readonly [number, number], n?: number) => [number, number][];
export declare const INTEGRALS: readonly Material[];
//# sourceMappingURL=kit-integrals.d.ts.map