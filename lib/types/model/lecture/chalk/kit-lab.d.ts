import { type Material } from './kit-types.js';
/** 络合滴定：加了 V 毫升以后溶液里还剩多少金属离子。 */
export declare function metalLeft(K: number, c: number, V0: number, cY: number, V: number): number;
/** 沉淀滴定：加了 V 毫升银离子以后，溶液里的银离子。 */
export declare function silverLeft(Ksp: number, c: number, V0: number, cAg: number, V: number): number;
/** 减压后的沸点，克劳修斯–克拉佩龙，℃。 */
export declare const boilsAt: (Tb: number, dH: number, P: number) => number;
/** 离心力是重力的几倍。 */
export declare const pullOf: (r: number, rpm: number) => number;
/** 折线上 x 处的值，两头照最边上那段延长。 */
export declare const along: (pts: readonly (readonly number[])[], x: number) => number;
export declare const LABS: readonly Material[];
//# sourceMappingURL=kit-lab.d.ts.map