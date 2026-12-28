import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare const real: (n: number) => string;
export declare const positive: (key: string, cn: string, en: string, v: number, step: number, unit: string, hi?: number) => import("../physics/types.js").Control;
export declare const bodyName: (i: number, zh: boolean) => string;
export declare function rolling(p: Params, t: number): {
    i: number;
    ratio: number;
    mass: number;
    end: number;
    s: number;
    v: number;
    a: number;
    k: number;
    spin: number;
    loss: number;
    omega: number;
    angle: number;
    arrived: boolean;
}[];
export declare function radiusTurn(p: Params, t: number): {
    r: number;
    I: number;
    L: number;
    w: number;
    angle: number;
    K: number;
    change: number;
    start: number;
};
export declare const rigid: Collection;
//# sourceMappingURL=rigid-body.d.ts.map