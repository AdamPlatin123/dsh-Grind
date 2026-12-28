import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare const particles: string[];
export declare const sources: string[];
export declare function channel(p: Params): {
    a: {
        names: string[];
        mass: number;
        nullMass: boolean;
        totals: number[];
    };
    b: {
        names: string[];
        mass: number;
        nullMass: boolean;
        totals: number[];
    };
    diff: number[];
    cm: number;
    threshold: number;
    open: boolean;
    ok: boolean;
};
export declare const verdict: (ok: boolean, zh: boolean) => "通过这 4 项" | "Passes 4 checks" | "被排除" | "Ruled out";
export declare function breaking(p: Params): {
    a: number;
    b: number;
    v: number;
    curvature: number;
    radial: number;
    vector: number;
    potential: (x: number) => number;
    min: number;
    proton: number;
    valence: number;
    ratio: number;
};
export declare const checks: Collection;
//# sourceMappingURL=particles-checks.d.ts.map