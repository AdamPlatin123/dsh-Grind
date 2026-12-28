import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare function transferHeat(p: Params, t: number): {
    A: number;
    B: number;
    s: number;
    metal: {
        contact: number;
        Q: number;
    };
    wood: {
        contact: number;
        Q: number;
    };
    conv: number;
    rad: number;
};
export declare const wien = 2897771.955;
export declare function spectral(T: number, wavelength: number): {
    value: number;
    logB: number;
};
export declare function spectrum(p: Params, t: number): {
    T: number;
    peak: number;
    wavelength: number;
    B: number;
    top: number;
    total: number;
};
export declare function meniscus(p: Params, t: number): {
    r: number;
    h: number;
    force: number;
    weight: number;
    cos: number;
    T: number;
    capLength: number;
};
export declare const transfer: Collection;
//# sourceMappingURL=thermo-transfer.d.ts.map