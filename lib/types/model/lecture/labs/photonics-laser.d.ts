import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
type Level = {
    d: number;
    s: number;
};
export declare function solveLight(p: Params, refine?: number): {
    path: Level[];
    trip: boolean;
    peak: number;
    reach: number | null;
    T: number;
    time: (i: number) => number;
    at: (t: number) => Level;
};
export declare function laser(p: Params, end?: number): {
    path: Level[];
    trip: boolean;
    peak: number;
    reach: number | null;
    T: number;
    time: (i: number) => number;
    at: (t: number) => Level;
};
export declare const sizeMessage: (zh: boolean) => "这组条件要更小的步长。缩短演示时长再试。" | "A finer grid is needed. Try a shorter time span.";
export declare const coherence: Collection;
export {};
//# sourceMappingURL=photonics-laser.d.ts.map