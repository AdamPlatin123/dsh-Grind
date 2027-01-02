import { type Material } from './kit-types.js';
/** 弱酸电离：x² = Ka(c − x)。 */
export declare const freeH: (Ka: number, c: number) => number;
/** 能量分布：能量至少有 a 倍 RT 的分子占多少。 */
export declare const above: (a: number) => number;
export declare const BONDS: readonly Material[];
//# sourceMappingURL=kit-bonds.d.ts.map