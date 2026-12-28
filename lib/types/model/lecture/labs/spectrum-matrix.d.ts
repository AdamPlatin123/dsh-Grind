import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare function minor(a: number, b: number, c: number, d: number): number;
export declare function folds(p: Params): number[];
export declare function orient(p: Params, t: number): {
    a: number;
    b: number;
    c: number;
    d: number;
    det: number;
    area: number;
};
export declare const direction: (v: number, zh: boolean) => "逆时针" | "顺时针" | "压成线或点" | "Collapsed" | "Clockwise" | "Counterclockwise";
export declare function changeBase(p: Params, t: number): {
    x: number;
    y: number;
    s: number;
    h: number;
    alpha: number | null;
    beta: number | null;
    solutions: number;
};
export declare function projection(p: Params, t: number): {
    u: number;
    v: number;
    x: number;
    y: number;
    k: number;
    a: number;
    b: number;
    rx: number;
    ry: number;
    best: number | null;
    error: number;
    normal: number;
};
export declare function svd(p: Params, t: number): {
    s: number;
    r: number;
    i: number;
    j: number;
    x: number;
    y: number;
    X: number;
    Y: number;
    cx: number;
    cy: number;
    rank: number;
    err: number;
    dist: number;
    repeated: boolean;
};
export declare const matrix: Collection;
//# sourceMappingURL=spectrum-matrix.d.ts.map