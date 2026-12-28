import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare function controller(p: Params): {
    rows: {
        t: number;
        x: number;
        v: number;
        j: number;
        f: number;
    }[];
    end: number;
    low: number;
    peak: number;
    peakAt: number;
    first: number | undefined;
    r: number;
    cut: boolean;
    dt: number;
    at: (t: number) => {
        i: number;
        t: number;
        x: number;
        v: number;
        j: number;
        f: number;
    };
};
export declare const regulation: Collection;
//# sourceMappingURL=applied-control.d.ts.map