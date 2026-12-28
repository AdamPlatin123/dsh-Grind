import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare function packetPair(p: Params, t: number): {
    λ: number;
    k: number;
    d: number;
    lo: number;
    hi: number;
    v: number;
    u: number;
    group: number;
    time: number;
    phase: number;
    envelope: number;
    height: (x: number) => number;
    outline: (x: number) => number;
};
export declare function emPair(p: Params, t: number, x?: number): {
    E: number;
    B: number;
    y: number;
    z: number;
    ey: number;
    ez: number;
    by: number;
    bz: number;
    flux: number;
    time: number;
};
export declare const waves: Collection;
//# sourceMappingURL=continuum-waves.d.ts.map