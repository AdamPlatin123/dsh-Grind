import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare function energyStep(h: number, k: number): {
    x: number;
    v: number;
    energy: number;
    modified: number;
    rx: number;
    rv: number;
    rk: number;
    log10: number;
    lower: number;
    upper: number;
};
type Point = {
    x: number;
    y: number;
    inside: boolean;
};
export declare function longRun(p: Params, t: number): {
    total: number;
    k: number;
    now: {
        x: number;
        v: number;
        energy: number;
        modified: number;
        rx: number;
        rv: number;
        rk: number;
        log10: number;
        lower: number;
        upper: number;
    };
    estimate: (i: number) => number | null;
    hits: (i: number) => number;
    se: (i: number) => number;
    points: Point[];
};
export declare const lengthFloor: (p: Params) => number;
export declare const linearRange: (p: Params) => boolean;
export declare function measuring(p: Params, t: number): {
    total: number;
    k: number;
    bias: number;
    sigma: number;
    cal: number;
    target: number;
    at: (i: number) => {
        A: number;
        B: number;
        noise: number;
        area: number;
        error: number;
        random: number;
        shared: number;
        u: number;
    } | null;
    now: {
        A: number;
        B: number;
        noise: number;
        area: number;
        error: number;
        random: number;
        shared: number;
        u: number;
    } | null;
    limit: number;
};
export declare const errors: Collection;
export {};
//# sourceMappingURL=crossover-errors.d.ts.map