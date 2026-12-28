import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
type Pt = [number, number];
export declare function polygon(p: Params, t: number): {
    a: number;
    b: number;
    cap: number;
    u: number;
    v: number;
    f: ([x, y]: Pt) => number;
    vertices: Pt[];
    low: number;
    best: number;
    level: number;
    winners: Pt[];
    dim: number;
};
export declare const optName: (i: number, zh: boolean) => string;
export declare function optimizePath(p: Params, t: number): {
    f: (x: number) => number;
    d: (x: number) => number;
    dd: (x: number) => number;
    x: number;
    y: number;
    v: number;
    rows: {
        x: number;
        y: number;
        v: number;
    }[];
    issue: string;
    newton: boolean;
    convex: boolean;
};
export declare const optimize: Collection;
export {};
//# sourceMappingURL=numerical-opt.d.ts.map