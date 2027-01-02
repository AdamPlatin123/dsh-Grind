import { type Material } from './kit-types.js';
/** 一阶贝塞尔函数，直接积出来。 */
export declare const J1: (x: number) => number;
/** 圆孔衍射的亮度：中间是 1，x = πD·sin θ/λ。 */
export declare const airy: (x: number) => number;
/** 两种偏振各反射多少。 */
export declare const fresnel: (n1: number, n2: number, deg: number) => {
    s: number;
    p: number;
};
export declare const RAYS: readonly Material[];
//# sourceMappingURL=kit-rays.d.ts.map