import type { Params, PhysicsSpec } from './types.js';
export declare const tank: {
    height: number;
    start: number;
    bottom: number;
};
export declare const startDepth: (p: Params) => number;
/** 保留早期的 0.25 s 观察点，其余只演到位置、速度都收敛或碰到支架。
 * 旧课显式指定 5 s 时仍可继续看静止帧，见 checkModel。 */
export declare function buoyancyDuration(p: Params): number;
export declare function buoyancyAt(p: Params, t: number): {
    density: number;
    liquid: number;
    gravity: number;
    fullLift: number;
    litres: number;
    depth: number;
    speed: number;
    ratio: number;
    displaced: number;
    weight: number;
    lift: number;
    support: number;
    resistance: number;
    resting: boolean;
    settled: boolean;
};
export declare function pressureAt(p: Params, t: number): {
    liquid: number;
    gravity: number;
    depth: number;
    gauge: number;
    absolute: number;
};
export declare function heatAt(p: Params, t: number): {
    mass: number;
    hot: number;
    cold: number;
    left: number;
    right: number;
    equilibrium: number;
    difference: number;
    tau: number;
    heat: number;
};
export declare function gasAt(p: Params): {
    volume: number;
    temperature: number;
    moles: number;
    nRT: number;
    absolute: number;
    rate: number;
};
export declare function phaseAt(p: Params, t: number): {
    melt: number;
    thawed: number;
    boil: number;
    end: number;
    elapsed: number;
    stage: string;
    temperature: number;
    ice: number;
    liquid: number;
    vapour: number;
    heat: number;
};
export declare const fluids: Record<string, PhysicsSpec>;
//# sourceMappingURL=fluids.d.ts.map