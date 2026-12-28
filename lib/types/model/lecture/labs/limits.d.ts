import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare function punctured(p: Params, t: number): {
    a: number;
    e: number;
    d: number;
    best: number;
    works: boolean;
    cap: number;
    h: number;
    error: number;
    x: number;
    L: number;
};
export declare function sumsAt(n: number): {
    h: number;
    s: number;
};
export declare function seriesAt(p: Params, t: number): {
    bh: number;
    bs: number;
    h: number;
    s: number;
    n: number;
};
export declare function accumulation(p: Params, t: number): {
    x: number;
    u: number;
    dx: number;
    height: number;
    area: number;
    rate: number;
};
export declare const models: Collection;
//# sourceMappingURL=limits.d.ts.map