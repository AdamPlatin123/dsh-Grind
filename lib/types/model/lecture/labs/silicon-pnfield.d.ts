import { type Params } from './lab-kit.js';
export declare function abrupt(p: Params, t: number): {
    na: number;
    nd: number;
    bias: number;
    builtIn: number;
    barrier: number;
    width: number;
    xp: number;
    xn: number;
    peak: number;
    field: (x: number) => number;
    biasAtN: (length: number) => number;
    fixed: number;
    ratio: number;
    flow: number;
};
export declare function halfSpan(p: Params): number;
export declare const pnfield: import("./definitions.js").LessonLab;
//# sourceMappingURL=silicon-pnfield.d.ts.map