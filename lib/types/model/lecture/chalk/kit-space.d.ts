import type { Part } from './types.js';
export type XY = readonly [number, number];
export type V3 = readonly [number, number, number];
type Look = Record<string, string | number | boolean>;
export declare const dot3: (a: V3, b: V3) => number;
export declare const cross3: (a: V3, b: V3) => V3;
export declare const len3: (a: V3) => number;
export declare const add3: (a: V3, b: V3, k?: number) => V3;
export declare const unit3: (a: V3) => V3;
/** 课本上画长方体的样子：x 往右，y 往里，z 往上。 */
export declare const cabinet: ([x, y, z]: V3) => XY;
/** 从斜上方看：x 朝左下，y 朝右，z 朝上。`eye` 是朝着人的方向。 */
export declare const view: (turn?: number, lift?: number) => {
    see: (q: V3) => XY;
    eye: V3;
};
export declare const seg: (id: string, see: (q: V3) => XY, a: V3, b: V3, more?: Look, kind?: "line" | "arrow") => Part;
export declare const wire: (id: string, see: (q: V3) => XY, list: readonly V3[], more?: Look) => Part;
export declare const spot: (id: string, see: (q: V3) => XY, q: V3, more?: Look) => Part;
export declare const word: (id: string, see: (q: V3) => XY, q: V3, text: string, more?: Look) => Part;
/** 三根坐标轴。 */
export declare const axes3: (see: (q: V3) => XY, L: V3, back?: number) => Part[];
/** 图要多大：把点都包进去，四边留一点。 */
export declare const around: (spots: readonly XY[], pad?: number, low?: number) => {
    x: number[];
    y: number[];
};
/** 长方体八个角：下面一圈 A、B、C、D，上面一圈跟着。 */
export declare const corners: (a: number, b: number, c: number) => V3[];
export declare const EDGES: readonly (readonly [number, number])[];
/** 长方体的十二条棱，挡在后面的三条画虚线。 */
export declare const boxOf: (id: string, see: (q: V3) => XY, list: readonly V3[], hidden: number, more?: Look) => Part[];
/** 平面 n·q = d 在一个正方体里露出来的那一块。 */
export declare const slice: (n: V3, d: number, mid: V3, half: number) => V3[];
/** 直线 q + t·d 落在正方体里的一段。 */
export declare const inside: (q: V3, d: V3, mid: V3, half: number) => [V3, V3] | undefined;
export declare const ring3: (f: (t: number) => V3, n?: number, from?: number, to?: number) => V3[];
export {};
//# sourceMappingURL=kit-space.d.ts.map