import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare const cubic: (x: number) => number;
export declare const slope: (x: number) => number;
export declare const roundAt: (n: number, t: number) => number;
export declare function rootTrace(p: Params, t: number): {
    rows: {
        lo: number;
        hi: number;
        x: number;
        y: number;
    }[];
    issue: string;
    x: number;
    y: number;
    lo: number;
    hi: number;
    bisect: boolean;
};
export declare function rootIssue(issue: string, zh: boolean): "" | "导数太接近 0，无法确定切线截距。" | "Derivative too close to zero for a tangent intercept." | "已到浮点精度，停止细分。" | "Stopped at floating-point resolution." | "区间左端必须小于右端。" | "The lower end must be below the upper end." | "两端同号，本例不能用二分法夹根。" | "Matching signs do not bracket this root.";
export declare const rungeFn: (x: number) => number;
export declare function interpolant(n: number, cheb: boolean): {
    nodes: number[];
    evalAt: (x: number) => number;
    trapezoid: number;
};
export declare function interpolation(p: Params, t: number): {
    degree: number;
    value: number;
    truth: number;
    error: number;
    shown: number;
    integral: number;
    nodes: number[];
    evalAt: (x: number) => number;
    trapezoid: number;
};
export declare const models: Collection;
//# sourceMappingURL=numerical.d.ts.map