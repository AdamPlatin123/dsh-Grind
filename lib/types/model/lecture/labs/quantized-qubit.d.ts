import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare function spinVector(p: Params, t: number): {
    dt: number;
    θ: number;
    φ: number;
    x: number;
    y: number;
    z: number;
    chance: number;
    result: number;
    length: number;
    purity: number;
};
export declare function chsh(p: Params, t: number): {
    u: number;
    S: number;
    pairs: {
        a: number;
        b: number;
        corr: number;
        pp: number;
        pn: number;
        np: number;
        nn: number;
    }[];
    selected: {
        a: number;
        b: number;
        corr: number;
        pp: number;
        pn: number;
        np: number;
        nn: number;
    };
};
export declare const information: Collection;
//# sourceMappingURL=quantized-qubit.d.ts.map