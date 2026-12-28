import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare function fieldOscillator(p: Params): {
    grid: number[];
    k: number;
    n: number;
    profile: number[];
    freq: number;
    excess: number[];
    vacuum: number[];
    total: number[];
    energy: number;
    frequencies: number[];
};
export declare const me = 0.51099895, mu = 105.6583755;
export declare function vertices(p: Params): {
    incoming: string;
    outgoing: string;
    L: boolean;
    R: boolean;
    ein: number[];
    eout: number[];
    enough: boolean;
    virtual: number | null;
    allowed: boolean;
    mom: number | null;
    theta: number;
    cm: number;
    px: number | null;
    py: number | null;
};
export declare const mz = 91.1876, alphaZ = 0.118, beta: number;
export declare const runningAt: (alpha: number, q: number) => number;
export declare function scaleRun(p: Params, t: number): {
    q: number;
    value: number;
    change: number;
    slope: number;
};
export declare const models: Collection;
//# sourceMappingURL=particles.d.ts.map