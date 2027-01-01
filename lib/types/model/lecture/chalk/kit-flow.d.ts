import { type Material } from './kit-types.js';
type XY = readonly [number, number];
/** 一串管子从水箱接出来：流速由能量方程解出来，再一段段扣掉损失。 */
export declare function heads(H: number, l: readonly number[], d: readonly number[], rough: number): {
    v: number[];
    total: XY[];
    press: XY[];
    Q: number;
};
export declare const FLOW: readonly Material[];
export {};
//# sourceMappingURL=kit-flow.d.ts.map