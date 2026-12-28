import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare function stationaryMix(p: Params, t: number): {
    q: number;
    φ: number;
    mean: number;
    right: number;
    density: (x: number) => number;
    second: number;
};
export declare function orbitalShape(state: number, r: number): {
    radial: number;
    density: (u: number) => number;
    inside: number;
};
type Dot = {
    x: number;
    y: number;
    z: number;
    r: number;
};
export declare function samples(p: Params): Dot[];
export declare const countCloud: (t: number) => number;
export declare const models: Collection;
export {};
//# sourceMappingURL=quantized.d.ts.map