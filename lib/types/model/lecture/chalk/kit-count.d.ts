/** 离散数学第二批：度、欧拉路和哈密顿路，平面图的欧拉公式，生成函数凑数，递推展开成树。 */
import { type Link } from './kit-links.js';
import { type Material } from './kit-types.js';
/** 每条边走一遍（Hierholzer）；走不成就是 undefined。 */
export declare function eulerWalk(names: readonly string[], links: readonly Link[]): string[] | undefined;
/** 每个点走一遍；先找能绕回来的，再找走得通的。 */
export declare function hamiltonWalk(names: readonly string[], links: readonly Link[]): string[] | undefined;
/** 平面图的面：沿着边走，每次都往最左拐。最外面那一圈也算。 */
export declare function facesOf(spots: ReadonlyMap<string, {
    x: number;
    y: number;
}>, links: readonly Link[]): string[][];
/** 凑数的表：每一行多许用一种，格子里是凑法数。 */
export declare function coinRows(coins: readonly number[], n: number, once: boolean): number[][];
export declare const COUNT: readonly Material[];
//# sourceMappingURL=kit-count.d.ts.map