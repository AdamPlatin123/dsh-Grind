import { type Material } from './kit-types.js';
/** 把食物网摆开：先随便摆，再一个个换位置，直到箭头不从别的格子上穿过去、少交叉。 */
export declare function placeWeb(rows: readonly (readonly string[])[], eats: readonly (readonly [string, string])[], pitch: number): Map<string, number>;
/** 食物网：`草>兔` 的箭头，从吃的最底下排起。 */
export declare function webOf(links: readonly string[]): {
    names: string[];
    eats: readonly (readonly [string, string])[];
    level: Map<string, number>;
    chains: string[][];
} | string;
export declare const CELL: readonly Material[];
//# sourceMappingURL=kit-cell.d.ts.map