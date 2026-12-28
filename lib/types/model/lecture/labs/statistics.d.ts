import type { Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
/** 仅用于小规模课堂抽样。每次从同一种子重算，开区间避免 log(0)。 */
export declare function draws(seed: number): () => number;
export declare const sizeAt: (t: number, n: number, e?: number) => number;
export declare function toss(p: Params, t: number): {
    xs: number[];
    n: number;
    heads: number;
    last: boolean;
    rate: number | undefined;
};
/** 同一个像素列里的极高点和极低点按原顺序保留。最后一次无论如何都画。 */
export declare function coinTrace(p: Params, t: number, width: number): {
    points: {
        j: number;
        rate: number;
    }[];
    n: number;
    heads: number;
    last: boolean;
    rate: number | undefined;
};
export declare function coverage(p: Params, t: number): {
    n: number;
    bars: {
        lo: number;
        hi: number;
        center: number;
        covers: boolean;
    }[];
    count: number;
    mean: number;
    radius: number;
    sigma: number;
    miss: number;
};
export declare function flagged(p: Params, t: number): {
    real: number;
    other: number;
    yes: number;
    no: number;
    all: number;
    prob: number;
    phase: number;
};
export declare function sampling(p: Params, t: number): {
    n: number;
    bins: number[];
    current: number[];
    last: number;
    mean: number;
    se: number;
};
export declare function mix(p: Params, t: number): {
    rows: {
        first: number;
        second: number;
        w: number;
        total: number;
    }[];
    phase: number;
    gap: number;
};
export declare const models: Collection;
//# sourceMappingURL=statistics.d.ts.map