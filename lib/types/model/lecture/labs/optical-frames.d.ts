import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare function photon(p: Params, t: number): {
    g: number;
    h: number;
    v: number;
    proper: number;
    time: number;
    period: number;
    x: number;
    y: number;
    travel: number;
    dx: number;
};
export declare function boost(p: Params, t: number): {
    x: number;
    u: number;
    v: number;
    g: number;
    next: number;
    space: number;
    interval: number;
    bound: number;
};
export declare const relative: Collection;
//# sourceMappingURL=optical-frames.d.ts.map