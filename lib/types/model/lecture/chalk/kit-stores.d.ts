import { type Material } from './kit-types.js';
/** 树状数组：第 i 格管住以 i 结尾、长 lowbit(i) 的一段。 */
export declare const lowbit: (i: number) => number;
export declare const fenwickWalk: (i: number) => number[];
/** 计数排序、基数排序的每一趟：按哪一位分，分完的样子。 */
export declare function radixRun(list: readonly number[]): {
    digit: number;
    buckets: number[][];
    after: number[];
}[];
/** 希尔排序：按每个间隔各做一遍插入排序。 */
export declare function shellRun(list: readonly number[], gaps: readonly number[]): number[][];
interface BNode {
    keys: number[];
    kids: BNode[];
}
/** B 树一个个插，满了就从中间分开、中间那个往上提。`m` 是最多几个孩子。 */
export declare function bTree(keys: readonly number[], m: number): {
    root: BNode;
    splits: number;
};
export declare const STORES: readonly Material[];
export {};
//# sourceMappingURL=kit-stores.d.ts.map