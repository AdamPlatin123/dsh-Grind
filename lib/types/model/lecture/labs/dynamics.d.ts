import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare const positive: (log: number) => string;
export declare function kernel(p: Params, t: number): {
    x: number;
    time: number;
    density: string;
    ratio: string;
    relative: (u: number) => number;
    sigma: number;
    peakAt: number;
    logpeak: number;
};
export declare function membrane(p: Params, t: number): {
    period: number;
    time: number;
    u: (x: number, y: number) => number;
    base: (x: number, y: number) => number;
    q: number;
    z: number;
};
export declare const direction: (double: boolean, x: number, y: number) => readonly [number, number];
export declare const invariant: (x: number, y: number) => number;
export declare function portrait(p: Params, t: number): {
    x: number;
    y: number;
    points: (readonly [number, number])[];
    drift: number;
    rate: readonly [number, number];
};
export declare const models: Collection;
//# sourceMappingURL=dynamics.d.ts.map