import { type Material } from './kit-types.js';
/** 差分方程 y[n] = Σ b x[n−k] + Σ a y[n−k] 的冲激响应。 */
export declare function echo(b: readonly number[], a: readonly number[], n: number): number[];
/** 一列列消元数出秩。 */
export declare function rankOf(rows: readonly (readonly number[])[]): number;
/** [B AB …] 和 [C; CA; …] 的秩。 */
export declare function reach(A: readonly (readonly number[])[], B: readonly number[], C: readonly number[]): {
    ctrl: number;
    obs: number;
};
export interface Gain {
    from: number;
    to: number;
    g: number;
}
/** 梅森公式：所有前向通路、所有回路、Δ 和总增益。 */
export declare function mason(n: number, arrows: readonly Gain[], end: number): {
    paths: {
        nodes: number[];
        g: number;
        rest: number;
    }[];
    loops: {
        nodes: number[];
        g: number;
    }[];
    delta: number;
    T: number;
};
export declare const STEER: readonly Material[];
//# sourceMappingURL=kit-steer.d.ts.map