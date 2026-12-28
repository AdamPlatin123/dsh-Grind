/**
 * 知识点有向图算法：环检测与稳定拓扑排序（纯函数，无副作用）。
 */
import type { Concept, Edge } from './schema.js';
/** 检测有向图（from -> to）是否存在环；用于 tutor_map 写入校验。 */
export declare function hasCycle(concepts: readonly Concept[], edges: readonly Edge[]): boolean;
/** 对未归档知识点做稳定的拓扑排序（Kahn，按原顺序打破平局）。 */
export declare function topologicalOrder<T extends Concept>(concepts: readonly T[], edges: readonly Edge[]): T[];
/** 这些知识点直接或间接需要先会的全部前置，不含它们自己。 */
export declare function prerequisiteClosure(targets: Iterable<string>, edges: readonly Edge[]): Set<string>;
/**
 * 沿前置往前找，每条路径上最近的已排课前置：遇到排了课的就停，没排课的跨过去接着找。
 * 大纲的前置顺序检查和「为什么排在这里」共用这一条规则。
 * 按 `edges` 的顺序深度优先，去重，不含自己；有环也会停。归档的知识点不能跨，`edges` 只传两端都没归档的。
 */
export declare function nearestScheduled(id: string, edges: readonly Edge[], isScheduled: (id: string) => boolean): string[];
//# sourceMappingURL=graph.d.ts.map