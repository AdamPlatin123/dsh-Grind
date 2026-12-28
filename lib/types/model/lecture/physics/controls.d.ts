import type { Control, Params } from './types.js';
/** 只用于可以把近地面重力看成常量的题。卫星轨道另由 GM / r² 求。 */
export declare const gravity: Control;
/** 题面上的 g 和早期讲稿里的 gravity 是同一个量。 */
export declare const keyOf: (key: string) => string;
/** field 一直用 mT。原题用 T 时明写 fieldT，绝不按数值大小猜单位。 */
export declare const valueOf: (item: {
    key: string;
    value: number;
}) => number;
/** 题目按外层 min/max 校验。保留原来便于用手拖的区间，不让量程决定模型能不能算。 */
export declare const domain: (c: Control, min: number, max: number, limit?: string) => Control;
/** 一道题要能在原条件附近调，也要能跨过会改变现象的点，如液体密度或焦距。 */
export declare function rulerFor(c: Control, given: number, conditions?: Params): Control;
/** 不用统一保留五位小数，10⁻⁶ 和 1.01×10⁻⁶ 在轨迹实验里是不同的起点。 */
export declare function controlText(n: number, step: number): string;
/** 只改屏幕播放速度，不改采样时间、课件的终点或圈选回执。 */
export declare function playbackRate(duration: number, preferred?: number): number;
/** 正轴上限向上取整到便于分格的数。只用在画面，读数和回报始终按原值算。 */
export declare function niceTop(value: number): number;
export declare const digits: (v: number, significant?: number) => string;
//# sourceMappingURL=controls.d.ts.map