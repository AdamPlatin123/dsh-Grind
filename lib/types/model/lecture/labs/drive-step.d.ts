import { type Params } from './lab-kit.js';
export declare const pulses = 8;
export declare function stepAt(p: Params, k: number): {
    k: number;
    a: 0 | 1 | -1;
    b: 0 | 1 | -1;
    level: number;
    electric: number;
    rotor: number;
    travel: number;
    size: number;
    step: number;
};
export declare function stepAtTime(p: Params, t: number): {
    k: number;
    a: 0 | 1 | -1;
    b: 0 | 1 | -1;
    level: number;
    electric: number;
    rotor: number;
    travel: number;
    size: number;
    step: number;
};
export declare function stepSequence(p: Params, zh: boolean): string;
export declare const stepdrive: import("./definitions.js").LessonLab;
//# sourceMappingURL=drive-step.d.ts.map