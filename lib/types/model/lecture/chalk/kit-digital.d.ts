import { type Material } from './kit-types.js';
/** 化简的输入：式子或者写 1 的格子。 */
export declare function mapOf(expr: string, ones: readonly number[], names: string): {
    names: string[];
    ones: number[];
};
/** 触发器：给每拍的输入，返回每拍之后的 Q。 */
export declare function flipRun(how: string, a: readonly number[], b: readonly number[], q: number): number[];
/** 序列检测：看到几位对得上就在第几个状态。返回每个状态读 0、读 1 去哪，读完整不整。 */
export declare function matcher(pattern: string, overlap: boolean): {
    to: number;
    hit: boolean;
}[][];
export declare const DIGITAL: readonly Material[];
//# sourceMappingURL=kit-digital.d.ts.map