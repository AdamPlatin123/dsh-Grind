import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare function resolveDemo(p: Params, t: number): {
    age: number;
    hit: boolean;
    old: string;
    fresh: string;
    source: string;
    warm: string;
    cold: string;
    remain: number;
    expired: boolean;
    queries: string | number;
};
type Key = number | null;
type Pair = {
    a: number;
    b: number | null;
};
export declare function joinRows(p: Params, t?: number): {
    left: Key[];
    right: Key[];
    out: Pair[];
    last: {
        i: number;
        j: number;
        equal: boolean | null;
        pad: boolean;
    } | undefined;
    log: {
        i: number;
        j: number;
        equal: boolean | null;
        pad: boolean;
    }[];
    distinct: number;
};
export declare function btree(p: Params, t?: number): {
    keys: number[];
    leaves: number[][];
    sep: number[];
    first: number;
    last: number;
    page: number;
    duplicate: boolean;
    writes: number;
    splits: number;
    end: number;
    visits: number;
    matches: number[];
    split: number;
};
export declare function ledger(p: Params, t: number): {
    a: number;
    b: number;
    commit: number;
    read: number;
    visible: boolean;
    after: boolean;
    first: number | null;
    second: number | null;
    actualA: number;
    actualB: number;
    combined: number | null;
    privateA: number;
    privateB: number;
};
export declare const models: Collection;
export {};
//# sourceMappingURL=database.d.ts.map