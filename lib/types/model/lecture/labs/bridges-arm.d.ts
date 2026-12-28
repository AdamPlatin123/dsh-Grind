import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare function planArm(p: Params): {
    a: number;
    b: number;
    inner: number;
    outer: number;
    r: number;
    min: number;
    u: number;
    target: boolean;
    clear: boolean;
    eps: number;
    point: (f: number) => {
        x: number;
        y: number;
    };
};
export declare function armState(p: Params, t: number): {
    g: {
        a: number;
        b: number;
        inner: number;
        outer: number;
        r: number;
        min: number;
        u: number;
        target: boolean;
        clear: boolean;
        eps: number;
        point: (f: number) => {
            x: number;
            y: number;
        };
    };
    d: number;
    x: number;
    y: number;
    f: number;
    count: number;
    valid: boolean;
    center: boolean;
    pose: {
        ex: number;
        ey: number;
        q1: number;
        q2: number;
    } | null;
    other: {
        ex: number;
        ey: number;
        q1: number;
        q2: number;
    } | null;
};
export declare const arms: Collection;
//# sourceMappingURL=bridges-arm.d.ts.map