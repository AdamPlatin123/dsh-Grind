import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare const edgeID: (a: number, b: number) => number;
export declare function party(p: Params): {
    edges: {
        a: number;
        b: number;
        red: boolean;
        index: number;
    }[];
    n: number;
    v: number;
    around: number[];
    red: (a: number, b: number) => boolean;
    friends: number[];
    others: number[];
    major: number[];
    witness: number[];
    triangles: number[][];
    same: number;
};
export declare const lanes: readonly [readonly [0, 1], readonly [0, 2], readonly [1, 3], readonly [2, 3], readonly [1, 2]];
export declare function flows(p: Params, t: number): {
    cap: number[];
    values: number[];
    stage: number;
    last: {
        path: number[];
        add: number;
    } | undefined;
    cut: {
        S: boolean[];
        edges: (boolean | undefined)[];
        size: number;
    };
    cuts: {
        S: boolean[];
        edges: (boolean | undefined)[];
        size: number;
    }[];
    total: number;
};
export declare const combinatorics: Collection;
//# sourceMappingURL=topology-edges.d.ts.map