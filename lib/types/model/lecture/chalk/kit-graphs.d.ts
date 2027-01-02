/** 数据结构里的图和几种拆开来做的办法：存法、最短路、关键路径、强连通、区间、分治、多路归并。 */
import { type Link } from './kit-links.js';
import { type Material } from './kit-types.js';
/** 一张表一轮轮允许多经过一个点。第 0 张只有直接的边。 */
export declare function floyd(names: readonly string[], links: readonly Link[]): number[][][];
/** 关键路径：每个事件最早、最晚什么时候。有圈就没有答案。 */
export declare function critical(names: readonly string[], links: readonly Link[]): {
    early: Map<string, number>;
    late: Map<string, number>;
    tight: boolean[];
    order: string[];
} | undefined;
/** 强连通分量：互相走得到的算一伙。点不多，直接看谁到得了谁。 */
export declare function strongParts(names: readonly string[], links: readonly Link[]): string[][];
/** 矩阵连乘：每一段最少乘几次，从哪里断开。 */
export declare function chain(sizes: readonly number[]): {
    cost: number[][];
    cut: number[][];
};
export declare const GRAPHS: readonly Material[];
//# sourceMappingURL=kit-graphs.d.ts.map