import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare const trainingText: readonly [0, 1, 2, 1, 3];
export declare function adaptStep(p: Params, t: number): {
    mask: boolean[];
    count: number;
    low: boolean;
    stage: number;
    A: number[][];
    B: number[][];
    g: number[][];
    update: number[][];
    matrix: number[][];
    loss: number;
    params: number;
    distribution: number[][];
    prob: number;
};
export declare function toolLoop(p: Params, t: number): {
    attempts: number;
    done: number;
    ok: boolean;
    stop: boolean;
    list: number[];
    result: number | null;
};
export declare const training: Collection;
//# sourceMappingURL=engineering-training.d.ts.map