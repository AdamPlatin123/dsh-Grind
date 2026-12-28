import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare function translate(p: Params): {
    bytes: number;
    vpn: number;
    offset: number;
    pfn: number;
    pa: number;
    path: string[];
};
export declare function atAddress(p: Params, t: number): {
    kind: string;
    i: number;
    hit: boolean;
    miss: boolean;
    mapped: boolean;
    pte: boolean;
    fault: boolean;
    valid: boolean;
    bytes: number;
    vpn: number;
    offset: number;
    pfn: number;
    pa: number;
    path: string[];
};
export declare function pager(p: Params, t?: number): {
    seq: number[];
    history: {
        hit: boolean;
        out: number | undefined;
        row: number[];
        faults: number;
    }[];
    queue: number[];
    now: {
        hit: boolean;
        out: number | undefined;
        row: number[];
        faults: number;
    } | undefined;
    faults: number;
};
export declare const asBits: (n: number, count: number) => number[];
export declare function parityWord(p: Params): {
    sent: number;
    received: number;
    original: number[];
    bits: number[];
    flips: number[];
    data: number;
    detected: number;
    count: number;
};
export declare const models: Collection;
//# sourceMappingURL=memory.d.ts.map