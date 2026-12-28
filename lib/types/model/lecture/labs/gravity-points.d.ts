import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare function attraction(mu: number, x: number, y: number): {
    r: number;
    s: number;
    gx: number;
    gy: number;
    potential: number;
};
export declare function saddle(mu: number, i: number): {
    x: number;
    y: number;
};
export declare function restricted(p: Params, t: number): {
    g: {
        r: number;
        s: number;
        gx: number;
        gy: number;
        potential: number;
    };
    eq: {
        x: number;
        y: number;
    };
    q: {
        x: number;
        y: number;
        u: number;
        v: number;
    };
    q0: {
        x: number;
        y: number;
        u: number;
        v: number;
    };
    path: {
        x: number;
        y: number;
        u: number;
        v: number;
    }[];
    rotate: (x: number, y: number, time?: number) => {
        x: number;
        y: number;
    };
    span: number;
    gravity: number;
    rotating: number;
    drift: number;
    v: {
        x: number;
        y: number;
        u: number;
        v: number;
    };
    C: number;
    initial: number;
};
export declare const orbits: Collection;
//# sourceMappingURL=gravity-points.d.ts.map