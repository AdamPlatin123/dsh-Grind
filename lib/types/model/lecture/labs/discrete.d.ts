import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare function choose(n: number, k: number): number;
export declare function unionCount(p: Params, t: number): {
    n: number;
    k: number;
    once: number;
    twice: number;
    all: number;
    groups: {
        number: number;
        weight: number;
    }[];
    current: number;
    stage: number;
    order: number;
    total: number;
};
export declare function mod(x: number, n: number): number;
export declare function clockCalc(p: Params): {
    a: number;
    n: number;
    x: number;
    y: number;
    ax: number;
    ay: number;
    d: number;
    small: number;
    rows: {
        u: number;
        v: number;
        q: number;
        r: number;
    }[];
    equal: boolean;
    same: boolean;
};
export declare function continuation(p: Params, t: number): {
    rows: {
        n: number;
        a: number;
        b: number;
        bonus: number;
    }[];
    m: number;
    count: number;
    now: number;
    point: {
        n: number;
        a: number;
        b: number;
        bonus: number;
    };
};
export declare const models: Collection;
//# sourceMappingURL=discrete.d.ts.map