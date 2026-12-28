import type { Params, PhysicsSpec } from './types.js';
/** 横波中，x 是质点的平衡位置（m），y 是竖直位移（cm）。 */
export declare function transverse(p: Params, t: number): {
    wavelength: number;
    y: (x: number) => number;
};
/** 追踪从红结出发的一个波峰。每过一周期，交给下一座刚到 2 m 处的峰。 */
export declare function knotPhase(p: Params, t: number): {
    offset: number;
    cycle: number;
    fraction: number;
    mark: number;
    first: number;
    crestAt: number;
};
/** 声波的质点位移与压缩程度相差 1/4 周期。横坐标是平衡位置（m），位移用 μm。 */
export declare function longitudinal(p: Params, t: number): {
    wavelength: number;
    shift: (x: number) => number;
    compression: (x: number) => number;
};
/** 两列同向、同频、同波长的简谐波，f = 0.5 Hz，λ = 4 m。 */
export declare function superpose(p: Params, t: number): {
    first: (x: number) => number;
    second: (x: number) => number;
    sum: (x: number) => number;
    amplitude: number;
};
/** 薄透镜的有符号交接。朝光前进方向量像距，入射侧实物的物距为正。
 * 课堂的单镜画面只接收实物。表格还可算虚物以及中间像恰在下一片上的极限。 */
export declare function imageOf(p: Params): {
    v: number;
    m: number;
} | null;
/** 分清有限物交接、孔径问题和只求平行入射等效焦距的实验。 */
export declare function imagingTask(text: string): {
    pair: boolean;
    imaging: boolean;
    aperture: boolean;
};
/** 点电荷在原点，试探电荷在 x 正半轴，电量单位 nC。 */
export declare function coulomb(p: Params): {
    field: number;
    force: number;
};
/** 质子初速向上，B > 0 指向读者。坐标以米计，y 向上。 */
export declare function orbit(p: Params, t: number): {
    radius: null;
    period: null;
    force: number;
    x: number;
    y: number;
    ux: number;
    uy: number;
} | {
    radius: number;
    period: number;
    force: number;
    x: number;
    y: number;
    ux: number;
    uy: number;
};
/** 单匝固定线圈，向纸外为正，逆时针电流为正。忽略自感。
 * mT × m² = mWb，mWb/s = mV，mV / Ω = mA。
 */
export declare function induction(p: Params, t: number): {
    field: number;
    flux: number;
    emf: number;
    current: number;
};
export declare const inductionDuration: (p: Params) => number;
export declare const waves: Record<string, PhysicsSpec>;
//# sourceMappingURL=waves.d.ts.map