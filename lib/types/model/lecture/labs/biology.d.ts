import type { Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare function peas(p: Params, t: number): {
    a: string;
    b: string;
    n: number;
    grid: string[];
    white: number;
    rate: number;
};
export declare function growth(p: Params, t: number): {
    total: number;
    change: number;
    middle: number;
};
export declare function water(p: Params, t: number): {
    now: number;
    c1: number;
    c2: number;
    end: number;
    move: number;
    dir: number;
};
export declare function stock(p: Params, t: number): {
    generation: number;
    shares: number[];
    fraction: number;
    other: number;
};
export declare function split(p: Params, t: number, meiosis: boolean): {
    cells: number;
    count: number;
    doubled: boolean;
    phase: number;
    dna: number;
};
export declare const models: Collection;
//# sourceMappingURL=biology.d.ts.map