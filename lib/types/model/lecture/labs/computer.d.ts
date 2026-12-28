import type { Collection } from './definitions.js';
import type { Params } from './lab-kit.js';
export declare const keys: string[];
type Pass = {
    order: number[];
    j: number;
    swap: boolean;
    round: number;
    settled: number;
};
export declare function passes(p: Params): {
    values: number[];
    frames: Pass[];
    order: number[];
    first: number;
};
export declare function bubble(p: Params, t: number): {
    count: number;
    total: number;
    values: number[];
    order: number[];
    first: number;
    j: number;
    round: number;
    slot: number;
    swaps: number;
    settled: number;
    phase: number;
    move: boolean;
};
export declare function stack(p: Params, t: number): {
    n: number;
    step: number;
    level: number;
    frames: number[];
    up: boolean;
    base: boolean;
    returned: number | undefined;
    resumed: number;
};
export declare const nameAt: (n: number) => string;
export declare const edges: [number, number][];
export declare function walk(p: Params, t: number): {
    todo: number[];
    parent: number[];
    order: number[];
    dfs: boolean;
    start: number;
    seen: Set<number>;
    tail: number | undefined;
};
export declare const models: Collection;
export declare function links(p: Params, t: number): {
    next: number[];
    path: number[];
    cycle: boolean;
    step: number;
    visited: number[];
    after: number;
    order: number;
};
export declare function flight(p: Params, t: number): {
    send: number;
    response: number;
    delay: number;
    arrival: number;
    ms: number;
    end: number;
    forward: {
        front: number;
        back: number;
        received: number;
    };
    back: {
        front: number;
        back: number;
        received: number;
    };
};
export {};
//# sourceMappingURL=computer.d.ts.map