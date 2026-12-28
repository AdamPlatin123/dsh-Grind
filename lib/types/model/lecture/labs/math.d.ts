import type { Collection } from './definitions.js';
import type { Params } from './lab-kit.js';
/** f(x)=x²。提前展开差商，避免很小的 h 让两次近似相等的平方相减。 */
export declare function chord(p: Params, t: number): {
    a: number;
    h: number;
    b: number;
    rise: number;
    slope: number;
    limit: number;
};
export declare function slopeScale(p: Params): {
    min: number;
    max: number;
    step: number;
    start: number;
};
/** 相邻矩形合成等面积的一列。连续 m 个整数的方差为 (m²−1)/12。 */
export declare function strips(n: number, dx: number, sample: number, capacity: number): {
    first: number;
    count: number;
    x: number;
    width: number;
    height: number;
}[];
export declare function sums(p: Params, t: number): {
    n: number;
    b: number;
    dx: number;
    left: number;
    right: number;
    total: number;
    exact: number;
};
export declare function sinePoint(p: Params, t: number): {
    angle: number;
    theta: number;
    x: number;
    y: number;
};
export declare const models: Collection;
//# sourceMappingURL=math.d.ts.map