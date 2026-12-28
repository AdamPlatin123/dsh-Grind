import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare const expectedWait: (p: Params) => number;
export declare function renewal(p: Params, t: number): {
    mean: number;
    window: number;
    times: number[];
    intervals: {
        start: number;
        end: number;
        until: number;
        len: number;
        area: number;
    }[];
    probe: number;
    arrival: number;
    waiting: number;
    sample: number;
    theory: number;
};
export declare function game(p: Params, t: number): {
    points: number[];
    k: number;
    n: number;
    values: number[];
    stakes: number[];
    loss: number;
    chance: number;
    expected: number;
};
export declare const stochastic: Collection;
//# sourceMappingURL=counting-time.d.ts.map