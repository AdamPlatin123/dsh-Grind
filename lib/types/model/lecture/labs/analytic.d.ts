import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare function deformation(p: Params, t: number): {
    x: number;
    y: number;
    h: number;
    a: number;
    b: number;
    map: (u: number, v: number) => readonly [number, number];
    horizontal: readonly [number, number];
    vertical: readonly [number, number];
    difference: number;
    regular: boolean;
};
export declare function contour(p: Params, t: number): {
    u: number;
    v: number;
    terms: {
        x: number;
        hits: boolean;
        inside: boolean;
        weight: number;
        turn: number;
    }[];
    invalid: boolean;
    turns: number;
};
export declare function harmonicPair(p: Params, t: number): {
    n: number;
    m: number;
    coefficient: number;
    basis: (k: number, x: number) => number;
    f: (x: number) => number;
    proj: (x: number) => number;
    inner: number;
    distance: number;
    residual: number;
};
export declare const models: Collection;
//# sourceMappingURL=analytic.d.ts.map