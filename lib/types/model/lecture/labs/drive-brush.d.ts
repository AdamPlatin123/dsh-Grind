import { type Params } from './lab-kit.js';
export declare function brushAt(p: Params, t: number): {
    angle: number;
    current: number;
    force: number;
    x: number;
    torque: number;
    open: boolean;
};
export declare const brushScale: (p: Params) => {
    min: number;
    max: number;
    start: number;
    step: number;
};
export declare const commutator: import("./definitions.js").LessonLab;
//# sourceMappingURL=drive-brush.d.ts.map