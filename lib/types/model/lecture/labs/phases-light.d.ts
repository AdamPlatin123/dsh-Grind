import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare function buildLight(p: Params, t: number): {
    L: number;
    q: number;
    z: number;
    coherence: number | null;
    at: (x: number) => {
        re: number;
        im: number;
        relative: number;
    };
    now: {
        re: number;
        im: number;
        relative: number;
    };
    wavelength: number;
};
export declare const optics: Collection;
//# sourceMappingURL=phases-light.d.ts.map