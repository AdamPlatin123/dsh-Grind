import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare const logistic: (r: number, x: number) => number;
export declare function orbitMap(p: Params, t: number): {
    n: number;
    a: number[];
    b: number[];
    diff: number;
};
export declare function bifurcations(r: number): number[];
export declare function escapeSet(x: number, y: number, n: number): {
    escape: number;
    points: (readonly [number, number])[];
};
export declare function levels(p: Params, t: number): {
    escape: number;
    points: (readonly [number, number])[];
    n: number;
    k: number;
    count: number;
    area: number;
    scale: number;
};
export declare const discrete: Collection;
//# sourceMappingURL=dynamics-map.d.ts.map