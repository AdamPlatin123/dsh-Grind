import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare const intensity: (u: number, N: number) => number;
export declare function braggAngle(n: number, lambda: number, d: number): number | null;
export declare function diffraction(p: Params, t: number): {
    a: number;
    g: number;
    n: number;
    bragg: number | null;
    theta: number;
    q: number;
    u: number;
    I: number;
};
export declare const atomicMass = 1.66053906892e-27;
export declare function latticeMode(p: Params, t: number): {
    m: number;
    q: number;
    ratio: number;
    freq: number;
    top: number;
    phase: number;
    secondsPS: number;
    speed: number | null;
    vel: number;
    x: (j: number) => number;
    v: (j: number) => number;
    elastic: (j: number) => number;
    k: number;
    quantum: number;
};
export declare const models: Collection;
//# sourceMappingURL=lattice.d.ts.map