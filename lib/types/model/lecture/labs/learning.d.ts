import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare function tokenDemo(p: Params, t: number): {
    types: string[];
    parts: string[];
    merged: string[];
    vectors: number[][];
    corpus: {
        word: string;
        context: number;
    }[];
    cosine: number;
    target: number;
};
export declare function irq(p: Params): {
    start: number;
    wake: number;
    finish: number;
    due: number;
    latency: number;
    response: number;
    slack: number;
};
export declare function irqLimit(p: Params): number;
export declare const models: Collection;
//# sourceMappingURL=learning.d.ts.map