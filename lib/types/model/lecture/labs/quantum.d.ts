import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare function well(p: Params, t: number): {
    L: number;
    n: number;
    lo: number;
    hi: number;
    E: number;
    T: number;
    elapsed: number;
    probability: number;
    real: (f: number) => number;
    density: (f: number) => number;
    factor: number;
};
export declare function gaussian(p: Params, t: number): {
    x: number;
    k: number;
    dt: number;
    dx: number;
    dk: number;
    product: number;
    ts: number;
    position: (v: number) => number;
    momentum: (v: number) => number;
};
export declare function stern(p: Params): {
    mode: number;
    a: number;
    b: number;
    first: number;
    last: number;
    up: number;
    down: number;
    alive: number;
    plusA: number;
    plusB: number;
    minusA: number;
    minusB: number;
    plus: number;
    minus: number;
    bare: number;
};
export declare const models: Collection;
//# sourceMappingURL=quantum.d.ts.map