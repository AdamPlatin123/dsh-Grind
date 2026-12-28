import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare const minDebyeCount = 10;
export declare function screening(p: Params, t: number): {
    n: number;
    lambda: number;
    count: number;
    r: number;
    s: number;
    ratio: number;
    charge: number;
};
export declare function helix(p: Params, t: number): {
    at: (turns: number) => {
        x: number;
        y: number;
        z: number;
    };
    omega: number;
    radius: number;
    pitch: number;
    now: {
        x: number;
        y: number;
        z: number;
    };
    period: number;
    time: number;
};
export declare function opening(p: Params, t: number): {
    ga: number;
    gb: number;
    ea: number;
    eb: number;
    cap: number;
    width: number;
    avg: number;
    tau: number | null;
    ms: number;
    volts: (ms: number) => number;
    v: number;
    open: boolean;
    na: number;
    k: number;
    slope: number;
};
export declare function voltageAxis(p: Params): {
    min: number;
    max: number;
    start: number;
    step: number;
};
export declare const models: Collection;
//# sourceMappingURL=crossover.d.ts.map