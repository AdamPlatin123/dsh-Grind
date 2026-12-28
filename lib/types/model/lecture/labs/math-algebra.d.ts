import type { Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare function warp(p: Params, t: number): {
    x: number;
    y: number;
    u: number;
    a: number;
    b: number;
    det: number;
    kind: number;
};
export declare const polar: (p: Params, t: number) => {
    angle: number;
    r: number;
    x: number;
    y: number;
};
export declare function elimination(p: Params, t: number): {
    step: number;
    rows: number[][];
    before: number[] | null;
    x: number;
    y: number;
    z: number;
};
export declare const algebra: Collection;
//# sourceMappingURL=math-algebra.d.ts.map