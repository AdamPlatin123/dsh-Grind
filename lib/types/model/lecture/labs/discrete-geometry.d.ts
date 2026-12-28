import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare function cutConic(p: Params, t: number): {
    e: number;
    l: number;
    k: number;
    s: number;
    c: number;
    radius: number;
    u: number;
    v: number;
    x: number;
    z: number;
    focus: number;
    line: number | null;
    cap: number;
    dF: number;
    dLine: number | null;
    angle: number;
    kind: number;
};
export declare const conicName: (i: number, zh: boolean) => string;
export type Point3 = [number, number, number];
export declare const dot3: (v: Point3, w: Point3) => number;
export declare const cross3: (x: Point3, y: Point3) => Point3;
export declare const unit3: (v: Point3) => Point3;
export declare const corners: Point3[];
export declare const edges3: (readonly [number, number])[];
export declare function cubeEvents(p: Params): number[];
export declare function section(p: Params, t: number): {
    n: Point3;
    out: {
        p: Point3;
        x: number;
        y: number;
    }[];
    center: Point3;
    area: number;
    d: number;
    edges: number;
};
export declare const geometry: Collection;
//# sourceMappingURL=discrete-geometry.d.ts.map