import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare function exposure(j: number): number;
export declare function aperture(n: number, q: number): number;
export declare function plate(p: Params, t: number): {
    count: number;
    NA: number;
    theta: number;
    beta: number;
    out: number;
    guided: boolean;
    grazing: boolean;
    angle: number;
    limit: number;
    peak: number;
};
export declare const recording: Collection;
//# sourceMappingURL=photonics-plate.d.ts.map