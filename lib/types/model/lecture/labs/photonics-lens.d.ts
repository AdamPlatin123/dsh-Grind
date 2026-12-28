import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare function surfaceRay(R: number, n: number, h: number): {
    hit: number;
    focus: number;
    tip: number;
    paraxial: number;
};
export declare function objective(p: Params, t: number): {
    h: number;
    R: number;
    red: {
        hit: number;
        focus: number;
        tip: number;
        paraxial: number;
    };
    blue: {
        hit: number;
        focus: number;
        tip: number;
        paraxial: number;
    };
    A: number;
    C: number;
    d: number;
    parallel: boolean;
    invalid: boolean;
    back: number | null;
    effective: number | null;
};
export declare const lenses: Collection;
//# sourceMappingURL=photonics-lens.d.ts.map