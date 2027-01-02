import { type Material } from './kit-types.js';
type C = [number, number];
/** 从根写出多项式，高次在前。 */
export declare const fromRoots: (roots: readonly number[]) => number[];
/** 多项式的全部根（同时迭代，算准了就停）。 */
export declare function rootsOf(poly: readonly number[]): C[];
/** 闭环刚好稳不住的 K：没有就是 undefined。 */
export declare function lastK(poles: readonly number[], zeros: readonly number[]): number | undefined;
/** 劳斯表；首列碰到 0 就返回 undefined。 */
export declare function routh(coef: readonly number[]): number[][] | undefined;
/** 稳态误差那张图用的最简单的几个开环：K/(s+1)、K/s、K(s+1)/s²。 */
export declare function follow(type: number, input: string, K: number, T: number, steps?: number): number[];
export interface Loop {
    K: number;
    lag: readonly number[];
    lead: readonly number[];
    whole: number;
}
export declare const gainAt: ({ K, lag, lead, whole }: Loop, x: number) => number;
export declare const phaseOf: ({ lag, lead, whole }: Loop, x: number) => number;
export declare const cross: (f: (x: number) => number, from: number, to: number) => number | undefined;
export declare function margins(loop: Loop): {
    wc?: number;
    pm?: number;
    wg?: number;
    gm?: number;
};
export declare const CONTROL: readonly Material[];
export {};
//# sourceMappingURL=kit-control.d.ts.map