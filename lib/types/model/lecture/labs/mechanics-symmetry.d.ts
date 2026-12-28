import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare function evolve(x: number, v: number, k: number, m: number, t: number): {
    x: number;
    v: number;
};
export declare function symmetric(p: Params, t: number): {
    x: number;
    y: number;
    px: number;
    py: number;
    L: number;
    torque: number;
    work: number;
    energy: number;
    switchAt: number;
    kx: number;
    ky: number;
    end: number;
};
export declare const balances: Collection;
//# sourceMappingURL=mechanics-symmetry.d.ts.map