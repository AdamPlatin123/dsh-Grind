import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare function passage(p: Params): {
    a: number;
    b: number;
    v: number;
    len: number;
    Q: number;
    T: number;
    alpha: number;
    beta: number;
    time: (f: number) => number;
    x: (t: number) => number;
    area: (f: number) => number;
    at: (f: number) => {
        A: number;
        u: number;
        pressure: number;
        x: number;
    };
    ok: boolean;
};
export declare function molecules(p: Params, t: number): {
    L: number;
    sigma: number;
    rms: number;
    n: number;
    end: number;
    dots: {
        i: number;
        x: number;
        y: number;
        z: number;
        v: number;
    }[];
    pressure: number;
    estimated: number;
    wallP: number | null;
    density: (v: number) => number;
    sampleRms: number;
    mode: number;
};
export declare const fluids: Collection;
//# sourceMappingURL=waveflow-fluid.d.ts.map