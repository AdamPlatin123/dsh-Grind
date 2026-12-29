import { type Params } from './lab-kit.js';
export declare const focPeriod = 0.02;
export declare function rotateDQ(d: number, q: number, angle: number): readonly [number, number];
export declare function focAt(p: Params, t: number): {
    theta: number;
    shaft: number;
    estimate: number;
    d: number;
    q: number;
    alpha: number;
    beta: number;
    abc: import("./drive-phase.js").Phases;
    current: number;
    magnitude: number;
    psiD: number;
    psiQ: number;
    flux: number;
    torque: number;
};
export declare const vectorfoc: import("./definitions.js").LessonLab;
//# sourceMappingURL=drive-foc.d.ts.map