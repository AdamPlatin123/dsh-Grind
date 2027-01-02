import { type Material } from './kit-types.js';
/** 希尔方程：占满了多少。 */
export declare const hill: (S: number, K: number, h: number) => number;
/** 两态解折叠：温度 T 时还有多少是折好的，dH 以 kJ/mol 计。 */
export declare const folded: (T: number, Tm: number, dH: number) => number;
export declare const PROTEIN: readonly Material[];
//# sourceMappingURL=kit-protein.d.ts.map