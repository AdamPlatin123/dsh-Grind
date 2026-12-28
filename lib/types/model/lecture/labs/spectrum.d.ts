import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare function partial(n: number, x: number): number;
export declare function squareSum(p: Params, t: number): {
    n: number;
    x: number;
    high: number;
    percent: number;
};
export declare function pulseAt(width: number, amplitude: number, f: number): number;
export declare function pulse(p: Params, t: number): {
    w: number;
    a: number;
    f: number;
    value: number;
    zero: number | null;
    dc: number;
};
export declare const models: Collection;
//# sourceMappingURL=spectrum.d.ts.map