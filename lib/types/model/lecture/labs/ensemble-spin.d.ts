import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare const side = 12;
export declare function energy(s: ArrayLike<number>, h: number): number;
export declare function cost(s: ArrayLike<number>, i: number, h: number): number;
export declare const criticalSpin: number;
export declare function lattice(p: Params, t: number): {
    rows: {
        spins: Int8Array<ArrayBuffer>;
        mag: number;
        accept: number;
        energy: number;
    }[];
    n: number;
    row: {
        spins: Int8Array<ArrayBuffer>;
        mag: number;
        accept: number;
        energy: number;
    };
    d: number;
    prob: number;
    near: number[];
};
export declare const magnets: Collection;
//# sourceMappingURL=ensemble-spin.d.ts.map