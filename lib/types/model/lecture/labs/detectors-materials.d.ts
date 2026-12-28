import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare function domainState(p: Params, t: number): {
    H: number;
    M: number;
    spins: number[];
    history: {
        H: number;
        M: number;
        t: number;
    }[];
    thresholds: number[];
    positive: number;
};
export declare function cooling(p: Params, t: number): {
    T: number;
    initial: number;
    d: number;
    critical: number;
    threshold: number;
    crossing: number | null;
    perfect: boolean;
    superconducting: boolean;
    lambda: number | null;
    profile: (x: number) => number;
    center: number;
};
export declare const materials: Collection;
//# sourceMappingURL=detectors-materials.d.ts.map