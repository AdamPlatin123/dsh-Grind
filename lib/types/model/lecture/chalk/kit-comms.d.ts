import { type Material } from './kit-types.js';
/** 一个码元经过带宽 BT 的高斯低通后，离它中间 t 个码元处还剩多少。 */
export declare const smear: (t: number, BT: number) => number;
/** 眼睛最大张开多少：1 是全开，0 是合上了。 */
export declare const eyeOpen: (BT: number) => number;
/** 匹配滤波的输出：方波脉冲和自己滑着重合多少，再加上一串固定的杂音。 */
export declare function matched(A: number, T: number, N0: number): {
    dt: number;
    got: number[];
    out: number[];
};
/** 卷积编码器：每个抽头是一串 0、1，第一位接当前输入。 */
export declare function convCode(data: string, taps: readonly string[]): {
    state: string;
    out: string;
}[];
export declare const COMMS: readonly Material[];
//# sourceMappingURL=kit-comms.d.ts.map