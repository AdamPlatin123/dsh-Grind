import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare function transmission(p: Params, t: number, slices?: number): {
    E: number;
    V: number;
    w: number;
    k: number;
    T: number;
    R: number;
    logT: number;
    values: number[];
    j: number;
    x: number;
    here: number;
    potential: number;
    slices: number;
    unresolved: boolean;
    ramp: boolean;
    action: number;
};
export declare function expText(log: number): string;
export declare const barriers: Collection;
//# sourceMappingURL=quantum-tunnel.d.ts.map