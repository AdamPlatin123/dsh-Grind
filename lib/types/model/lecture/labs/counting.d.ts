import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare function remainders(p: Params): {
    m: number;
    n: number;
    a: number;
    b: number;
    d: number;
    period: number;
    candidates: number[];
    solution: number | undefined;
    squares: number[];
    roots: number[];
};
export declare function remainderRow(p: Params, t: number): {
    row: number[];
    count: number;
    found: number[];
    m: number;
    n: number;
    a: number;
    b: number;
    d: number;
    period: number;
    candidates: number[];
    solution: number | undefined;
    squares: number[];
    roots: number[];
};
export declare function li(x: number): number;
export declare function primeTable(p: Params): Uint32Array<ArrayBufferLike>;
export declare function primeCount(p: Params, t: number): {
    x: number;
    count: number;
    approx: number;
    density: number;
    last: number;
    pi: Uint32Array<ArrayBufferLike>;
};
export declare const models: Collection;
//# sourceMappingURL=counting.d.ts.map