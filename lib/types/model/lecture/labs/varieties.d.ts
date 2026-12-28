import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare function intersections(p: Params): {
    c: number;
    real: number;
    infinity: number;
    nonreal: number;
    points: {
        x: number;
        y: number;
    }[];
    touch: boolean;
    mult: number;
    total: number;
};
export declare function tangent(p: Params): {
    linear: number;
    quadratic: number;
    u: number;
    v: number;
    dim: number;
    space: number;
    regular: boolean;
    first: boolean;
    full: boolean;
};
export declare const models: Collection;
//# sourceMappingURL=varieties.d.ts.map