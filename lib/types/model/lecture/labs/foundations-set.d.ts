import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare const prefixes: number[];
export declare function omitted(p: Params, t: number): {
    rows: string[];
    output: number[];
    witness: boolean[];
    k: number;
    distinct: number;
};
export declare const families: readonly [readonly [readonly [1, 2], readonly [2, 3], readonly [1, 3]], readonly [readonly [1, 2], readonly [2], readonly []], readonly [readonly [2], readonly [1, 2, 3], readonly [1, 3]]];
export declare function order(p: Params, t: number): {
    mode: number;
    k: number;
    visible: number;
    rows: readonly [readonly [1, 2], readonly [2, 3], readonly [1, 3]] | readonly [readonly [1, 2], readonly [2], readonly []] | readonly [readonly [2], readonly [1, 2, 3], readonly [1, 3]];
    select: number[];
    hits: boolean[];
    total: number;
    image: string[];
    labels: string[];
    maximum: boolean;
};
export declare const sets: Collection;
//# sourceMappingURL=foundations-set.d.ts.map