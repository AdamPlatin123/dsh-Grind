import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare const people: string[];
export declare function meeting(p: Params, t: number): {
    rows: number[];
    common: number;
    each: number;
    k: number;
    witness: number[];
    count: number;
};
export declare function numeralCode(n: string): string;
export declare function substitution(p: Params): {
    prefix: string;
    beta: string;
    chosen: string;
    sentence: string;
    reference: string;
    fixed: boolean;
};
export declare const logical: Collection;
//# sourceMappingURL=foundations-logic.d.ts.map