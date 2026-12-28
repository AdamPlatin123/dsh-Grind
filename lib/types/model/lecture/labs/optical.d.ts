import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare function pairSlit(p: Params, s: number): {
    s: number;
    degree: number;
    I: number;
    phase: number;
    cycles: number;
    delta: number;
    offset: number | null;
};
export declare const doubleAt: (p: Params, t: number) => {
    s: number;
    degree: number;
    I: number;
    phase: number;
    cycles: number;
    delta: number;
    offset: number | null;
};
export declare function interferenceAt(p: Params, s: number): {
    n: number;
    pitch: number;
    s: number;
    degree: number;
    u: number;
    v: number;
    envelope: number;
    gain: number;
    I: number;
    first: number;
    principal: number;
    dark: number | null;
};
export declare const singleAt: (p: Params, t: number) => {
    n: number;
    pitch: number;
    s: number;
    degree: number;
    u: number;
    v: number;
    envelope: number;
    gain: number;
    I: number;
    first: number;
    principal: number;
    dark: number | null;
};
export declare function polar(p: Params, t: number): {
    a: number;
    b: number;
    insert: boolean;
    i: number;
    j: number;
    out: number;
    direct: number;
    now: number;
    stage: number;
};
export declare const models: Collection;
//# sourceMappingURL=optical.d.ts.map