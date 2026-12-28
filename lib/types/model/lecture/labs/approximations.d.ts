import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare function unilateral(p: Params): {
    r: number;
    angle: number;
    n: number;
    head: {
        re: number;
        im: number;
    }[];
    c: number;
    first: number;
    inside: number;
    last: number;
    residual: number;
    re: number;
    im: number;
    part: number;
};
export declare const spectrumName: (i: number, zh: boolean) => "剩余谱" | "Residual spectrum" | "连续谱" | "Continuous spectrum" | "预解集" | "Resolvent set";
export declare function multiresolution(p: Params, level: number): {
    input: number[];
    bins: {
        mod: number;
        phase: number;
    }[];
    bands: number[][];
    mean: number;
    energy: number;
    out: number[];
    error: number;
};
export declare function elements(p: Params): {
    u: number[];
    rhs: number[];
    j: number;
    f: number;
    exact: number;
    value: number;
    error: number;
    a: number;
    n: number;
};
export declare const models: Collection;
//# sourceMappingURL=approximations.d.ts.map