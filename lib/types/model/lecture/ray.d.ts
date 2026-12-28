/**
 * 一束光从一种东西射进另一种东西。拐多少按折射定律算，反射多少按菲涅耳公式算。
 * 角度都是和法线（垂直于交界面的那条虚线）的夹角。
 */
import type { Locale, Medium, RayAction } from './types.js';
/** 折射率，钠黄光（589 纳米）。空气的 1.0003 当作 1。 */
export declare const INDEX: Readonly<Record<Medium, number>>;
export declare const MEDIA: Readonly<Record<Medium, Readonly<Record<Locale, string>>>>;
/** 射进来的角度最大到这里，再斜就贴着面走了。 */
export declare const MAX_ANGLE = 85;
export interface Bend {
    /** 折射角。null 是一点都没出去，全反射了。 */
    readonly out: number | null;
    /** 弹回来的光有几成。 */
    readonly back: number;
    /** 从这个角度起就全反射。光往更「密」的东西里走时没有。 */
    readonly critical: number | null;
}
export interface RayState {
    readonly from: Medium;
    readonly to: Medium;
    readonly angle: number;
}
export declare function bend({ from, to, angle }: RayState): Bend;
/** 主要的那束光往哪走：0 是顺着法线直穿过去，超过 90 就是弹回来了。猜的时候也用这个记法。 */
export declare const headingOf: (state: RayState) => number;
/** 学习者画的那一束，和真的比。 */
export declare function sayRay(action: RayAction, [drew]: readonly number[], locale: Locale): {
    readonly close: boolean;
    readonly text: string;
};
//# sourceMappingURL=ray.d.ts.map