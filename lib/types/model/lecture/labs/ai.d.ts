import type { Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare function probabilities(xs: number[], tau?: number): number[];
export declare function soften(p: Params, t: number): {
    tau: number;
    probs: number[];
};
export declare function gradientScale(p: Params): {
    min: number;
    max: number;
    start: number;
    step: number;
};
export declare function descent(p: Params, t: number): {
    step: number;
    xs: number[];
    x: number;
    loss: number;
};
/** 起点就在谷底：斜率是 0，学习率取多少都留在原地。 */
export declare const atMinimum: (p: Params) => boolean;
export declare function attend(p: Params, t: number): {
    step: number;
    keys: number[];
    values: number[];
    scores: number[];
    weights: number[];
    subtotal: number[];
    out: number;
};
export declare const models: Collection;
export declare function filterAt(p: Params, t: number): {
    input: number[];
    kernel: number[];
    index: number;
    outputs: number[];
    area: number[];
    out: number;
};
export declare function chain(p: Params, t: number): {
    step: number;
    z: number;
    f: number;
    loss: number;
    df: number;
    dz: number;
    dw: number;
};
//# sourceMappingURL=ai.d.ts.map