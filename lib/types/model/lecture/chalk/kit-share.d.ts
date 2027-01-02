import { type Material } from './kit-types.js';
interface Access {
    readonly who: number;
    readonly read: boolean;
    readonly come: number;
    readonly from: number;
    readonly to: number;
}
/** 读的可以一起，写的只能自己。`fair`：按先来后到，写的在等，后来的读的也排在后面。 */
export declare function lockRun(kinds: readonly string[], come: readonly number[], long: readonly number[], fair: boolean): Access[];
/** 空闲块里挑一块放：先碰到的、剩得最少的、最大的。 */
export declare function holeRun(holes: readonly number[], asks: readonly number[], how: string): {
    left: number[];
    took: number[];
}[];
interface Slice {
    readonly who: number;
    readonly level: number;
    readonly from: number;
    readonly to: number;
}
/** 多级反馈队列：新来的进第 1 级，时间片用完降一级。同时到齐，所以不用管抢占。 */
export declare function feedbackRun(burst: readonly number[], quanta: readonly number[]): Slice[];
export declare const SHARE: readonly Material[];
export {};
//# sourceMappingURL=kit-share.d.ts.map