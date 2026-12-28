import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare function engine(p: Params, t: number): {
    i: number;
    V: number;
    P: number;
    T: number;
    logV: number;
    L: number;
    H: number;
    z: number;
    eta: number;
    qh: number;
    qc: number;
    deltaU: number;
    work: number;
    R: number;
    ok: boolean;
};
export declare function chambers(p: Params, t: number): {
    n: number;
    max: number;
    k: number;
    first: number;
    history: number[];
    active: number;
    cells: boolean[];
    step: number;
    steps: number;
    S: (r: number) => number;
    entropy: number;
    logP: number;
};
export declare const stageName: (i: number, zh: boolean) => string;
export declare const models: Collection;
//# sourceMappingURL=thermo.d.ts.map