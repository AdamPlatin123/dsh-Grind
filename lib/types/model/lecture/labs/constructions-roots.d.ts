import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare function series(unity: boolean): {
    group: string[];
    orders: number[];
};
export declare function roots(unity: boolean): {
    x: number;
    y: number;
}[];
export declare function permutations(p: Params, t: number): {
    perm: string;
    map: string;
    points: {
        x: number;
        y: number;
    }[];
    orders: number[];
    n: number;
    solvable: boolean;
    fixed: number;
};
export declare const galois: Collection;
//# sourceMappingURL=constructions-roots.d.ts.map