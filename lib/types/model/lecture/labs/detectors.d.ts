import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare function trajectory(p: Params, t: number): {
    radius: number | null;
    hit: boolean;
    length: number;
    xy: (s: number, q?: number) => {
        x: number;
        y: number;
    };
    here: {
        x: number;
        y: number;
    };
};
export declare function diphoton(i: number): {
    p1: 77.2006 | 64.1091 | 73.7489 | 102.955 | 53.4409 | 87.7908 | 67.7696 | 122.629 | 48.7351 | 118.366;
    e1: 0.250438 | 0.473667 | 0.800788 | 0.979959 | -0.709665 | -0.149925 | -0.642111 | -0.0537272 | 0.0715947 | -0.85756;
    a1: 0.605505 | -0.815133 | 0.26102 | 0.148624 | 1.6423 | 2.36875 | -3.02522 | -1.79813 | -2.27934 | -0.505692;
    p2: 60.1382 | 58.6038 | 55.9369 | 76.694 | 46.4314 | 46.1165 | 61.0116 | 45.6784 | 73.5228 | 66.8998;
    e2: 0.650821 | 0.0320185 | 0.698872 | 0.815527 | 0.945537 | 0.0769467 | -0.602803 | -0.294025 | -1.07557 | -0.52723;
    a2: -1.539 | 2.58568 | 3.03502 | 1.67359 | -2.7167 | -0.292238 | -0.374396 | 2.52286 | 1.94246 | -1.98081;
    mass: number;
};
export declare function spectrum(p: Params, t: number): {
    counts: number[];
    base: number[];
    window: number;
    max: number;
    total: number;
    event: {
        p1: 77.2006 | 64.1091 | 73.7489 | 102.955 | 53.4409 | 87.7908 | 67.7696 | 122.629 | 48.7351 | 118.366;
        e1: 0.250438 | 0.473667 | 0.800788 | 0.979959 | -0.709665 | -0.149925 | -0.642111 | -0.0537272 | 0.0715947 | -0.85756;
        a1: 0.605505 | -0.815133 | 0.26102 | 0.148624 | 1.6423 | 2.36875 | -3.02522 | -1.79813 | -2.27934 | -0.505692;
        p2: 60.1382 | 58.6038 | 55.9369 | 76.694 | 46.4314 | 46.1165 | 61.0116 | 45.6784 | 73.5228 | 66.8998;
        e2: 0.650821 | 0.0320185 | 0.698872 | 0.815527 | 0.945537 | 0.0769467 | -0.602803 | -0.294025 | -1.07557 | -0.52723;
        a2: -1.539 | 2.58568 | 3.03502 | 1.67359 | -2.7167 | -0.292238 | -0.374396 | 2.52286 | 1.94246 | -1.98081;
        mass: number;
    };
};
export declare function oscillation(p: Params, t: number): {
    L: number;
    km: number;
    rate: number;
    amp: number;
    first: number | null;
    other: number;
    same: number;
    probability: (s: number) => number;
};
export declare const models: Collection;
//# sourceMappingURL=detectors.d.ts.map