import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare const earthRadius = 6371;
export declare function earthRay(p: Params, angle?: number): {
    v: number;
    w: number;
    b: number;
    i: number;
    j: number;
    alpha: number;
    entry: number;
    inner: number;
    touches: boolean;
    halt: boolean;
    delta: number | null;
    nodes: {
        x: number;
        y: number;
        t: number;
    }[];
    end: number;
    walk: (f: number) => {
        x: number;
        y: number;
        t: number;
    }[];
    distance: number | null;
    limit: number;
    ray: number;
    through: boolean;
};
export declare const interior: Collection;
//# sourceMappingURL=crossover-earth.d.ts.map