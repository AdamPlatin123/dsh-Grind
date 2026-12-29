import { type Params } from './lab-kit.js';
export declare const syncPeak: (p: Params) => number;
export declare const syncCycle = 0.02;
export declare function syncAt(p: Params, t: number): {
    readonly status: "lost";
    readonly field: number;
    readonly speed: number;
    readonly peak: number;
    readonly margin: number;
    readonly poleFlux: number;
    readonly delta?: never;
    readonly gap?: never;
    readonly rotor?: never;
} | {
    readonly status: "limit" | "locked";
    readonly field: number;
    readonly speed: number;
    readonly peak: number;
    readonly margin: number;
    readonly delta: number;
    readonly gap: number;
    readonly rotor: number;
    readonly poleFlux: number;
};
export declare const syncrotor: import("./definitions.js").LessonLab;
//# sourceMappingURL=drive-sync.d.ts.map