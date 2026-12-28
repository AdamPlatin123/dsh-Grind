import type { Params } from './lab-kit.js';
export declare function units(x: number): bigint;
export declare function exactRatio(x: number): string;
/** 入口已是 number，原题的小数按其往返无损的最短十进制串解释，不能声称还原了原始输入串。 */
export declare function decimalSum(a: number, b: number): string;
export declare function binarySum(p: Params): {
    a: number;
    b: number;
    raw: bigint;
    chosen: bigint;
    result: number;
    exact: boolean;
    low: number;
    high: number;
    half: boolean;
    f: number;
    lowBits: string;
    highBits: string;
    target: string;
    dl: bigint;
    dr: bigint;
};
export declare const floatModels: {
    floating: import("./definitions.js").LessonLab;
};
//# sourceMappingURL=digital-float.d.ts.map