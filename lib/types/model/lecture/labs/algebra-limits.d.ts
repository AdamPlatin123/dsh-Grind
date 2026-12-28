import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare function powerText(x: number, n: number): string;
export declare function limitTest(p: Params, t: number): {
    n: number;
    x: number;
    b: number;
    witness: number;
    error: number;
    bound: number;
    value: number;
    pass: boolean;
    equal: boolean;
};
export declare function cantor(n: number): {
    intervals: number[];
    touch: number;
    cells: number;
    length: number;
    upper: number;
};
export declare const level: (p: Params, t: number) => number;
export declare const analysis: Collection;
//# sourceMappingURL=algebra-limits.d.ts.map