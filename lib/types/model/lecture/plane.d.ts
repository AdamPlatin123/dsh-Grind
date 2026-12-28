/**
 * 坐标平面上的箭头：每支箭头现在在哪、一步变换变到哪、画面该框住多大一块。全是纯函数。
 *
 * 模型只说「u 是 (2, 1)」「w 是 2 倍 u 加 v」「整个平面乘上这个矩阵」，坐标都由程序算，画面和数字不会对不上。
 */
import type { PlaneAction, PlaneVector, TransformAction, VectorAction } from './types.js';
export type Mat = readonly [number, number, number, number];
export interface Vec {
    readonly x: number;
    readonly y: number;
}
export declare const IDENTITY: Mat;
export declare const apply: ([a, b, c, d]: Mat, { x, y }: Vec) => Vec;
/** 先做 `first`，再做 `then`。 */
export declare const compose: (then: Mat, first: Mat) => Mat;
export declare const det: ([a, b, c, d]: Mat) => number;
export declare const toMat: (values: readonly number[]) => Mat;
export declare function partway(matrix: Mat, t: number): Mat;
export interface Arrow extends PlaneVector {
    readonly x: number;
    readonly y: number;
}
export interface PlaneState {
    readonly arrows: readonly Arrow[];
    readonly grid: Mat;
}
export type PlaneMove = VectorAction | TransformAction;
/** 由别的箭头拼出来的，坐标现算。拼的时候只看排在它前面的，不会绕圈。 */
export declare function resolve(vectors: readonly PlaneVector[]): Arrow[];
export declare const startOf: (plane: Pick<PlaneAction, "vectors">) => PlaneState;
export declare function turnOf(state: PlaneState, move: PlaneMove): number;
/** 做完一步以后的样子。`t` 小于 1 就是半路上。 */
export declare function step(state: PlaneState, move: PlaneMove, t?: number): PlaneState;
/** 箭头从哪里出发：别的箭头的尖上，或者原点。 */
export declare function tailOf(arrows: readonly Arrow[], arrow: Arrow, depth?: number): Vec;
export declare function tipOf(arrows: readonly Arrow[], arrow: Arrow): Vec;
/** 有别的箭头从同一个起点、朝同一个方向穿过它的尖（或者这个点）：名字写在外面会被压住。 */
export declare function passedOver(arrows: readonly Arrow[], arrow: Arrow): boolean;
export interface PlaneLayout {
    readonly width: number;
    readonly height: number;
    readonly unit: number;
    readonly left: number;
    readonly right: number;
    readonly bottom: number;
    readonly top: number;
    readonly every: number;
    readonly toX: (x: number) => number;
    readonly toY: (y: number) => number;
}
/** 把这张图从头到尾会出现的箭头都框进去，横竖一样的比例，原点一定在里面。 */
export declare function layoutPlane(plane: PlaneAction, moves: readonly PlaneMove[], available: number, live?: readonly Arrow[]): PlaneLayout;
/** 网格线：第几条横线、竖线的两个端点。范围多留一些，变形以后也铺满。 */
export declare function gridLines(layout: PlaneLayout, grid: Mat): {
    readonly a: Vec;
    readonly b: Vec;
    readonly axis: boolean;
}[];
/** 坐标写短一点：最多两位小数，-0 写成 0。 */
export declare const num: (value: number) => string;
//# sourceMappingURL=plane.d.ts.map