import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export type Vec = readonly [number, number, number];
export declare const rad: number;
export declare const sphere: (a: number, b: number) => Vec;
export declare function routes(p: Params, t: number): {
    great: (q: number) => Vec;
    angle: number;
    parallel: number;
    lat: number;
    arc: number;
    f: number;
    graph: (x: number, y: number) => Vec;
    u: number;
    curvature: number;
    distance: number;
};
export declare function carry(angle: number, t: number): {
    a: number;
    point: Vec;
    arrow: Vec;
    reach: number;
    returning: number;
    distance: number;
};
export declare const surfaces: Collection;
//# sourceMappingURL=analytic-surfaces.d.ts.map