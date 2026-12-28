import type { Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare function pitch(p: Params, t: number): {
    low: number;
    high: number;
    span: number;
    ratio: number;
    difference: number;
    seconds: number;
    turns: readonly [number, number];
};
export declare function beat(p: Params, t: number): {
    low: number;
    high: number;
    diff: number;
    seconds: number;
    phase: number;
    height: number;
};
export declare function beatMarks(p: Params): import("./lab-kit.js").Moment[];
export declare function cross(p: Params, t: number): {
    outer: number;
    inner: number;
    grid: number;
    part: number;
    hits: {
        k: number;
        one: boolean;
        two: boolean;
        reached: boolean;
    }[];
    together: number;
    one: number;
    two: number;
    count: number;
};
export declare const models: Collection;
//# sourceMappingURL=music.d.ts.map