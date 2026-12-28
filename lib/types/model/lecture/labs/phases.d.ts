import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare function gasLimit(p: Params, t: number): {
    tc: number;
    initial: number;
    critical: number | null;
    temp: number;
    fraction: (T: number) => number;
    condensed: number;
    ratio: (speed: number, c: number) => number;
};
export declare function edgeChain(p: Params): {
    v: number;
    w: number;
    links: number[];
    states: {
        E: number;
        u: number[];
    }[];
    closest: {
        E: number;
        u: number[];
    }[];
    weights: number[];
    edge: number;
    positive: number;
    gap: number;
    pair: boolean;
    n: number;
};
export declare const models: Collection;
//# sourceMappingURL=phases.d.ts.map