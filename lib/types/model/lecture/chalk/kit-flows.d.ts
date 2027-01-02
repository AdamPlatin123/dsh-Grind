import { type Spot } from './kit-sketch.js';
import { type Material } from './kit-types.js';
export declare const soak: (Bi: number, Fo: number) => ((u: number) => number);
/** 沿程阻力系数：层流 64/Re，湍流按柯列布鲁克公式迭代。 */
export declare const rub: (Re: number, rough: number) => number;
/** 一块地按离哪颗种子最近来分。 */
export declare const shares: (seeds: readonly Spot[], box: readonly Spot[]) => Spot[][];
export declare const FLOWS: readonly Material[];
//# sourceMappingURL=kit-flows.d.ts.map