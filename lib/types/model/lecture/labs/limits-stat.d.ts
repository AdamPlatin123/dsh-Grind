import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare function regression(p: Params, t: number): {
    slope: number;
    b: number;
    dot: {
        x: number;
        y: number;
    };
    rows: {
        x: number;
        y: number;
    }[];
    include: boolean;
    fit: (x: number) => number;
    errors: number[];
    sse: number;
    r2: number;
    leverage: number | null;
};
export declare function binomial(n: number, p: number): {
    mass: number[];
    tail: number[];
};
export declare function tailTest(p: Params, t: number): {
    n: number;
    k: number;
    base: {
        mass: number[];
        tail: number[];
    };
    alt: {
        mass: number[];
        tail: number[];
    };
    alpha: number;
    cutoff: number;
    exact: number;
    more: number;
    counts: {
        exact: number;
        more: number;
        denominator: number;
    } | null;
    value: number;
    reject: boolean;
    type1: number;
    type2: number;
    tiny1: boolean;
    tiny2: boolean;
    other: number;
    h0: number;
    count: number;
    mistakes: number;
    missed: number;
};
export declare const inference: Collection;
//# sourceMappingURL=limits-stat.d.ts.map