import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare const masses: number[];
export declare function reached(p: Params, r: number): number | null;
export declare function starAt(p: Params, t: number): {
    age: number;
    mass: number;
    arr: number[][];
    logT: number;
    logL: number;
    T: number;
    L: number;
    R: number;
    requirement: number;
};
export declare const endTrack: (p: Params) => number;
export declare function galaxy(p: Params, i: number): {
    R: number;
    data: number;
    sigma: number;
    gas: number;
    disk: number;
    kepler: number;
    baryon: number | null;
    halo: number;
    total: number | null;
};
export declare const rowAt: (t: number) => number;
export declare function universe(p: Params, t: number): {
    coord: (i: number) => number;
    scale: number;
    distance: number;
    speed: number;
    wave: number;
    factor: number;
    elapsed: number;
};
export declare const models: Collection;
//# sourceMappingURL=starlight.d.ts.map