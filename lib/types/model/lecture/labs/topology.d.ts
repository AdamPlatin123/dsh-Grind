import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare function triangle(p: Params): {
    angle: number;
    sum: number;
    q: number;
    point: (t: number) => readonly [number, number];
};
export declare const vanish: (p: Params, t: number) => {
    left: number;
    right: number;
    inv: number;
    shift: number;
};
export declare function surface(p: Params, t: number): {
    n: number;
    hole: boolean;
    V: number;
    E: number;
    F: number;
    chi: number;
    angle: number;
    radius: (u: number) => number;
    axis: (u: number) => number;
    loop: number;
};
export declare function braidStep(state: number[], step: number): number[];
export declare const braid: (word: number[], colors: number[]) => number[][];
export declare function knot(p: Params, t: number): {
    word: number[];
    rows: number[][];
    solutions: number[];
    loop: boolean;
    crossings: number;
};
export declare const models: Collection;
//# sourceMappingURL=topology.d.ts.map