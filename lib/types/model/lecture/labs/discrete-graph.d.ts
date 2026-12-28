import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare const links: readonly [readonly [0, 1], readonly [1, 2], readonly [2, 0], readonly [0, 3], readonly [1, 3], readonly [2, 3]];
export declare const linkKey: (i: number) => string;
export declare function walk(p: Params, t: number): {
    active: number[];
    chosen: number[];
    conflicts: number[];
    degrees: number[];
    used: number[];
    maximum: number;
    match: boolean;
    route: number[];
    advance: number;
    odd: number;
    visited: number[];
    best: number;
};
export declare const graphs: Collection;
//# sourceMappingURL=discrete-graph.d.ts.map