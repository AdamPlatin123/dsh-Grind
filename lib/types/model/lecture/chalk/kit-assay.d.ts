import { type Material } from './kit-types.js';
/** 一串点配一条直线：斜率、截距、相关系数。 */
export declare function lineThrough(x: readonly number[], y: readonly number[]): {
    k: number;
    b: number;
    r: number;
};
/** 加了 `v` mL 滴定剂以后的 pH。弱酸可以有几级；碱放在瓶里就反过来算 pOH。 */
export declare function pHAfter({ weak, base, pK, c, V, ct }: {
    weak: boolean;
    base: boolean;
    pK: readonly number[];
    c: number;
    V: number;
    ct: number;
}, v: number): number;
export declare const ASSAY: readonly Material[];
//# sourceMappingURL=kit-assay.d.ts.map