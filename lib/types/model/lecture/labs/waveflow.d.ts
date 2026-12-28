import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare function stringWave(p: Params, t: number, f?: number): {
    L: number;
    n: number;
    amp: number;
    k: number;
    w: number;
    f: number;
    right: number;
    left: number;
    y: number;
    velocity: number;
    slope: number;
    kinetic: number;
    elastic: number;
    power: number;
    nu: number;
    total: number;
};
export declare function fronts(p: Params, t: number): {
    v: number;
    c: number;
    f: number;
    ratio: number;
    cycles: number;
    lambda: number;
    x: number;
    observer: number;
    waves: {
        i: number;
        x: number;
        r: number;
    }[];
    angle: number | null;
    ahead: number | null;
    behind: number;
    measured: number | null;
    time: number;
};
export declare const models: Collection;
//# sourceMappingURL=waveflow.d.ts.map