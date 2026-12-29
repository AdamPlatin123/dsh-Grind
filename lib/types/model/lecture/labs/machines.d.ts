import { type Params } from './lab-kit.js';
export declare const crest: (p: Params, k: number) => number;
/** 只交换 B 和 C 的时序。观测侧、三根绕组的空间正轴和 t=0 的参考轴都不动。 */
export declare function phaseFrame(p: Params, t: number): {
    theta: number;
    values: number[];
    axes: (readonly [number, number])[];
    components: (readonly [number, number])[];
    x: number;
    y: number;
    magnitude: number;
    mechanical: number;
    rpm: number;
    ms: number;
};
/** 每相每极对取一组整距线圈边，示意槽中的轴向电流。只取三相基波来算气隙磁场。
 * 电角为 p 倍机械角。A 轴在右，正电流从它上方的边流出纸面。换相序不挪槽。 */
export declare function windingSides(p: Params, t: number): {
    phase: number;
    degrees: number;
    current: number;
}[];
export declare const phaseText: (p: Params) => string;
/** 相电流以流入负载为正。中性线以回源为正。谐波与基波按各自频率相加。 */
export declare function neutralState(p: Params): {
    x: number;
    y: number;
    mag: number;
    angle: number | null;
    third: number;
    rms: number;
    meters: number[];
};
export declare function neutralSteps(p: Params, t: number): {
    points: [[number, number], [number, number], [number, number], [number, number]];
    x: number;
    y: number;
    mag: number;
    angle: number | null;
    third: number;
    rms: number;
    meters: number[];
};
export declare const models: {
    threephase: import("./definitions.js").LessonLab;
    rotatingfield: import("./definitions.js").LessonLab;
    neutralwire: import("./definitions.js").LessonLab;
};
//# sourceMappingURL=machines.d.ts.map