import { type Params } from './lab-kit.js';
export declare function characteristic(p: Params): {
    diode: (vd: number) => number;
    drop: (current: number) => number;
};
export declare function diodeLoad(p: Params, t: number): {
    supply: number;
    r: number;
    vd: number;
    vr: number;
    current: number;
    diode: (vd: number) => number;
    drop: (current: number) => number;
    load: (v: number) => number;
};
export declare const currentScale: (p: Params) => number;
export declare function readCurrent(ma: number): string;
export declare const diodeload: import("./definitions.js").LessonLab;
//# sourceMappingURL=devices-diode.d.ts.map