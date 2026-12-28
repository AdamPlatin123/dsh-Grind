import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
type Simplex = {
    at: number;
    vertices: number[];
};
type Bar = {
    start: number;
    end: number;
    dim: number;
};
export declare function rips(p: Params): {
    points: {
        x: number;
        y: number;
    }[];
    end: number;
    list: Simplex[];
    bars: Bar[];
    holes: Bar[];
};
export declare function filtration(p: Params, t: number): {
    visible: Simplex[];
    h0: number;
    h1: number;
    edges: Simplex[];
    triangles: Simplex[];
    points: {
        x: number;
        y: number;
    }[];
    end: number;
    list: Simplex[];
    bars: Bar[];
    holes: Bar[];
};
export declare const topology: Collection;
export {};
//# sourceMappingURL=varieties-holes.d.ts.map