import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare const bohrGHz = 13.9962449171;
export declare function zeemanLine(p: Params, t: number): {
    B: number;
    split: number;
    center: number;
    lines: {
        m: number;
        offset: number;
        f: number;
        weight: number;
        wavelength: number | null;
    }[];
    profile: (ν: number) => number;
    invalid: boolean;
    active: {
        m: number;
        offset: number;
        f: number;
        weight: number;
        wavelength: number | null;
    };
};
export declare function seriesLine(p: Params, t: number): {
    m: number;
    n: number;
    u: number;
    invalid: boolean;
    fraction: (i: number) => number;
    limit: number;
    lambda: number | null;
};
export declare const lines: Collection;
//# sourceMappingURL=quantized-spectral.d.ts.map