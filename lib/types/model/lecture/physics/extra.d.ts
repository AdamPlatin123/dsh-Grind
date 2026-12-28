import type { Params, PhysicsSpec } from './types.js';
export declare function push(p: Params, t: number): {
    normal: number;
    friction: number;
    a: number;
    x: number;
    v: number;
    applied: number;
};
export declare function balance(p: Params, t: number): {
    left: number;
    right: number;
    angle: number;
    k: number;
};
export declare function orbit(p: Params): {
    radius: number;
    speed: number;
    period: number;
    a: number;
};
export declare function emission(p: Params): {
    photon: number;
    cutoff: number;
    energy: number;
    digits: number;
};
export declare const extra: Record<string, PhysicsSpec>;
//# sourceMappingURL=extra.d.ts.map