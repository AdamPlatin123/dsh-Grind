import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare function conditioning(p: Params, t: number): {
    filter: number;
    collider: boolean;
    cells: number[];
    yes: number | null;
    no: number | null;
    difference: number | null;
    total: number;
};
export declare function distribution(p: Params): {
    mass: number[];
    begin: number;
    mean: number;
    variance: number;
};
export declare function sampleMean(p: Params, t: number): {
    count: number;
    last: number | null;
    histogram: number[];
    average: number | null;
    mass: number[];
    begin: number;
    mean: number;
    variance: number;
};
export declare function chain(p: Params, t: number): {
    a: number;
    n: number;
    flowAB: number;
    flowBA: number;
    steady: number | null;
    probs: number[];
    track: number[];
    moves: number;
};
export declare const models: Collection;
//# sourceMappingURL=chance.d.ts.map