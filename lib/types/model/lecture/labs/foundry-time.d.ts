import { type Params } from './lab-kit.js';
/** 单个集总 RC 段，作为长度缩放的极简对照。Ω × fF = 0.001 ps。 */
export declare function wireAt(p: Params, t: number, factor?: number): {
    length: number;
    squares: number;
    rw: number;
    cw: number;
    r: number;
    c: number;
    tau: number;
    half: number;
    value: number;
    current: number;
};
/** 半长导线的时间常数已知，横轴容得下 2 倍、4 倍两种猜法。 */
export declare function wireHorizon(p: Params): number;
export declare const wirelag: import("./definitions.js").LessonLab;
export declare function margins(p: Params): {
    protect: number;
    deadline: number;
    hold: number;
    setup: number;
    first: number;
    next: number;
    minPeriod: number;
};
export declare const earlyWindow: (p: Params) => number;
export declare const timingEnd: (p: Params) => number;
export declare const clockslack: import("./definitions.js").LessonLab;
//# sourceMappingURL=foundry-time.d.ts.map