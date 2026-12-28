import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare function expansion(p: Params, t: number): {
    time: (a: number) => number;
    scale: (s: number) => number;
    start: number;
    end: number;
    age: number;
    a: number;
    acceleration: number;
    transition: number | null;
    change: number | null;
    temperature: number;
    source: number;
    observer: number;
    f: number;
};
export declare const longWaveLimit: number;
export declare const longWave: (p: Params) => boolean;
export declare function interferometer(p: Params, t: number): {
    signal: number;
    arm: number;
    diff: number;
    optical: number;
    cos: number;
    sin: number;
    transform: (x: number, y: number) => {
        x: number;
        y: number;
    };
    ms: number;
    period: number;
};
export declare const models: Collection;
//# sourceMappingURL=gravity.d.ts.map