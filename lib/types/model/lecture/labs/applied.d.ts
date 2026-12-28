import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export type Tree = {
    name: string;
    size: number;
    children?: [Tree, Tree];
};
export declare const letters: string[];
export declare function mergeCodes(p: Params, t: number): {
    sum: number;
    leaves: {
        name: string;
        size: number;
    }[];
    states: Tree[][];
    step: number;
    merges: Tree[];
    codes: Record<string, string>;
    bits: number;
    entropy: number;
    raw: number;
    packed: number;
    tree: Tree[];
    average: number;
};
export declare function game(p: Params, t: number): {
    x: number;
    y: number;
    match: boolean;
    cells: number[][];
    probs: number[];
    moveRow: number[];
    moveCol: number[];
    pa: number;
    pb: number;
    da: number;
    db: number;
    eq: number;
    best: number;
    phase: number;
};
export declare const models: Collection;
//# sourceMappingURL=applied.d.ts.map