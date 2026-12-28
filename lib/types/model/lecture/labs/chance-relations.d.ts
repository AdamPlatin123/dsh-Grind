import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare function relation(p: Params, t: number): {
    rows: number[][];
    cols: number[];
    focus: number;
    bad: number;
    fn: boolean;
    injective: boolean;
    onto: boolean;
    both: boolean;
};
export declare function classify(p: Params, zh: boolean): string;
export declare function induction(p: Params, t: number): {
    entries: {
        n: number;
        source: number;
        link: boolean;
        trueAt: boolean;
        proven: boolean;
        sum: number;
    }[];
    base: boolean;
    step: number;
    cursor: number;
    all: boolean;
    m: number;
    mode: number;
    now: {
        n: number;
        source: number;
        link: boolean;
        trueAt: boolean;
        proven: boolean;
        sum: number;
    };
};
export declare const relations: Collection;
//# sourceMappingURL=chance-relations.d.ts.map