import { type Params } from './lab-kit.js';
export declare const vSat = 0.2;
export declare function npn(p: Params, t: number): {
    readonly ib: number;
    readonly rc: number;
    readonly vcc: number;
    readonly beta: number;
    readonly cap: number;
    readonly knee: number;
    readonly demand: number;
    readonly region: "active" | "edge" | "off" | "sat";
    readonly ic: number;
    readonly vce: number;
    readonly ie: number;
    readonly drop: number;
    readonly forced: number | null;
};
export declare function yLimit(p: Params): number;
export declare function npnName(region: ReturnType<typeof npn>['region'], zh: boolean): "截止" | "Cutoff" | "Saturation" | "饱和区" | "放大区" | "Active" | "刚到饱和边界" | "At saturation";
export declare const bjtload: import("./definitions.js").LessonLab;
//# sourceMappingURL=silicon-bjtload.d.ts.map