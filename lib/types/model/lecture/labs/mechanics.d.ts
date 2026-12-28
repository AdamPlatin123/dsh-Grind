import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare function action(p: Params, t: number): {
    x: number;
    v: number;
    eta: number;
    alt: number;
    base: number;
    trial: number;
    delta: number;
    T: number;
    ω: number;
    ν: number;
    tip: number;
};
export type XP = {
    x: number;
    p: number;
};
export declare const phaseSpan: (p: Params) => number;
export declare function hamilton(p: Params, t: number): {
    now: {
        x: number;
        p: number;
    };
    twin: {
        x: number;
        p: number;
    };
    vertices: {
        x: number;
        p: number;
    }[];
    area: number;
    H: number;
    ω: number;
    m: number;
    k: number;
    x: number;
    q: number;
    shift: (z: XP, dt: number) => {
        x: number;
        p: number;
    };
};
export declare const models: Collection;
//# sourceMappingURL=mechanics.d.ts.map