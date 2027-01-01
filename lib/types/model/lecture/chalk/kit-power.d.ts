import { type Material } from './kit-types.js';
/** 异步电机的实用公式：转差 s 时的转矩。 */
export declare const kloss: (s: number, top: number, sm: number) => number;
/** 三相不对称拆成正序、负序、零序。 */
export declare function sequences(size: readonly number[], angle: readonly number[]): {
    size: number;
    angle: number;
}[];
export declare const POWER: readonly Material[];
//# sourceMappingURL=kit-power.d.ts.map