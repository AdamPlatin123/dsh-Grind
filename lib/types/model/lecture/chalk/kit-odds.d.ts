import { type Material } from './kit-types.js';
type Shape = 'chi-square' | 't' | 'F';
export declare const below: (how: Shape, x: number, m: number, n: number) => number;
export declare const dense: (how: Shape, x: number, m: number, n: number) => number;
/** 左边占 q 的那个点。 */
export declare const cutAt: (run: (x: number) => number, q: number, lo: number, hi: number) => number;
export declare const bell: (x: number) => number;
export declare const ODDS: readonly Material[];
export {};
//# sourceMappingURL=kit-odds.d.ts.map