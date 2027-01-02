import { type Material } from './kit-types.js';
/** 四种优化器在同一个碗上走。碗的两个方向陡得不一样。 */
export declare function descend(how: string, rate: number, steep: number, steps: number): [number, number][];
/** 小网络一层层算。每个神经元一行：几个权重，最后一个是偏置。 */
export declare function forward(x: readonly number[], layers: readonly (readonly (readonly number[])[])[], act: string): {
    sum: number[];
    out: number[];
}[];
/** 极小化极大加剪枝。叶子从左往右，两层分叉，记下哪些叶子没看。 */
export declare function alphaBeta(leaves: readonly number[], each: number): {
    value: number[];
    best: number;
    skipped: number[];
};
export declare const NETS: readonly Material[];
//# sourceMappingURL=kit-nets.d.ts.map