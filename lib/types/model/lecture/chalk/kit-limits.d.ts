import { type Material } from './kit-types.js';
/** 二分：每次留下变号的那一半。 */
export declare const halving: (f: (x: number) => number, a: number, b: number, n: number) => [number, number][];
/** f(x, y) = 0 在方框里的线，按小格走，接成一段段。 */
export declare const zeroSet: (f: (x: number, y: number) => number, [x0, x1]: readonly [number, number], [y0, y1]: readonly [number, number], n?: number) => [number, number][][];
export declare const LIMITS: readonly Material[];
//# sourceMappingURL=kit-limits.d.ts.map