import type { Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare function arcAngles(p: Params, t: number): {
    position: number;
    arc: number;
    alpha: number;
};
export declare function taylor(p: Params, t: number, x?: number): {
    order: number;
    term: number;
    value: number;
    error: number;
};
export declare function mapping(p: Params, t: number, u?: number): {
    k: number;
    h: number;
    x: number;
    y: number;
};
export declare const curves: Collection;
//# sourceMappingURL=math-curves.d.ts.map