import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare function voyageTime(p: Params, t: number): {
    v: number;
    L: number;
    half: number;
    earth: number;
    x: number;
    local: number;
    properDistance: number;
    out: number;
    back: number;
    assigned: number;
};
export declare const Gsolar = 1476.62503805;
export declare function laboratory(p: Params, t: number): {
    dt: number;
    T: number;
    separation: number;
    reading: number;
    alpha: number;
    weak: boolean;
    light: (x: number) => number;
    k: number;
    arcsec: number;
    lateral: number;
    radial: number;
    u: number;
};
export declare function horizon(p: Params, t: number): {
    x: number;
    kind: string;
    factor: number | null;
    period: number | null;
    angle: number;
    z: number | null;
    energy: number | null;
    beta: number | null;
    radius: number;
    seconds: number | null;
};
export declare function orbitMessage(kind: string, zh: boolean): "视界处或以内没有静止发光者。" | "No static emitter at or inside the horizon." | "这里没有自由圆轨道。" | "No free circular orbit here." | "光子圆轨道，径向不稳定。" | "Photon orbit, radially unstable." | "有质量物体能绕圆，径向扰动会放大。" | "Circular orbit possible but unstable." | "最内稳定圆轨道的临界位置。" | "Marginally stable circular orbit." | "圆轨道稳定，小径向扰动有回复作用。" | "Stable circular orbit with radial restoring force.";
export declare const frames: Collection;
//# sourceMappingURL=ensemble-frames.d.ts.map