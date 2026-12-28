import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare function fittsLaw(p: Params): {
    ratio: number;
    id: number;
    ms: number;
};
export declare function chartScale(p: Params, t: number): {
    data: number[];
    area: boolean;
    base: number;
    top: number;
    size: number[];
    marks: number[];
    actual: number | null;
    apparent: number | null;
};
export declare const hci: Collection;
//# sourceMappingURL=engineering-design.d.ts.map