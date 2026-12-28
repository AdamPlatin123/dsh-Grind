import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare function levels(p: Params, t: number): {
    T: number;
    E: number;
    g: number;
    lo: number;
    factor: number;
    Z: number;
    prob: number;
    mean: number;
    variance: number;
    heat: number;
};
export declare function gases(p: Params, t: number): {
    slots: {
        j: number;
        E: number;
        f: number;
        b: number | null;
    }[];
    T: number;
    sum: number;
    energy: number;
    focus: {
        j: number;
        E: number;
        f: number;
        b: number | null;
    };
};
export declare const models: Collection;
//# sourceMappingURL=ensemble.d.ts.map