import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
type Pair = [number, number];
export declare const factors: Pair[];
export declare const symbols: string[];
export declare const multiply: ([a, b]: Pair, [c, d]: Pair) => Pair;
export declare const norm: ([a, b]: Pair) => number;
export declare function principal([a, b]: Pair, [c, d]: Pair): boolean;
export declare function factorization(p: Params): {
    list: number[];
    points: Pair[];
    lattice: Pair[];
    index: number;
    includes: boolean;
    m: number;
    probe: Pair;
    together: boolean;
    inside: boolean;
    test: number;
};
export declare const number: Collection;
export declare const dots: Pair[];
export declare function chord(p: Params): {
    P: Pair;
    Q: Pair;
    small: boolean;
    tangent: boolean;
    m: null;
    third: null;
    sum: null;
} | {
    P: Pair;
    Q: Pair;
    small: boolean;
    tangent: boolean;
    m: number;
    third: Pair;
    sum: Pair;
};
export declare const curves: Collection;
export {};
//# sourceMappingURL=varieties-number.d.ts.map