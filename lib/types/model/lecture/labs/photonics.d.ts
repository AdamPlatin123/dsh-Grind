import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare function gap(p: Params, t: number): {
    dt: number;
    I: number;
    included: number;
    B: number;
    Q: number;
    theta: number;
    power: number;
    R: number;
    r: number;
};
export declare function insertSlab(p: Params, t: number): {
    x: number;
    A: number;
    d: number;
    C0: number;
    f: number;
    C: number;
    V: number;
    Q: number;
    W: number;
    vacuum: number;
    loaded: number;
    work: number;
    field: number;
    initial: number;
};
export declare const models: Collection;
export declare const gapValid: (p: Params) => boolean;
export declare const gapWarning: (zh: boolean) => "尺度超过波长的 1%，准静态估算停用。" | "Scale exceeds 1% of a wavelength. Quasistatic estimate off.";
//# sourceMappingURL=photonics.d.ts.map