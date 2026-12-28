import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare function variational(p: Params, t: number): {
    a: number;
    b: number;
    e: number;
    curve: (u: number) => number;
    exact: number;
    first: number;
    second: number;
    trial: number;
    gap: number;
};
export declare function hardSphere(p: Params, t: number): {
    hit: boolean;
    X: number;
    Y: number;
    dx: number;
    dy: number;
    contact: number;
    theta: number;
};
export declare const approximation: Collection;
//# sourceMappingURL=quantized-bound.d.ts.map