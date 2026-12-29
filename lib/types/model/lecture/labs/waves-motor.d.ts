import { type Params } from './lab-kit.js';
export declare const motorEnd = 0.16;
export declare function slipAt(p: Params, load: number): number;
export declare function motorAt(p: Params, t: number): {
    sync: number;
    rpm: number;
    slip: number;
    delta: number;
    gap: number;
    rotor: number;
    mechanical: number;
    electrical: number;
    turn: number;
    ms: number;
};
export declare function speedScale(p: Params): {
    min: number;
    max: number;
    start: number;
    step: number;
};
export declare const slipmotor: import("./definitions.js").LessonLab;
//# sourceMappingURL=waves-motor.d.ts.map