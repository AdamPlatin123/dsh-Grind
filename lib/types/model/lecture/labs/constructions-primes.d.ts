import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare const heights: number[];
export declare function powers(high: number): {
    n: number;
    p: number;
    weight: number;
}[];
export declare function partials(x: number, n: number): number[];
export declare const residual: (x: number, n: number) => number;
export declare function explicit(p: Params, t: number): {
    x: number;
    n: number;
    psi: number;
    delta: number;
    estimate: number;
    error: number;
};
export declare const primes: Collection;
//# sourceMappingURL=constructions-primes.d.ts.map