import { type More } from './kit-sketch.js';
import { type Material } from './kit-types.js';
import type { Part } from './types.js';
/** 铰支座：一个小三角；滚动的下面再加两个小圆。 */
export declare const pin: (id: string, x: number, y: number, roll?: boolean, more?: More) => Part[];
/** 固定端：一道墙，背后几条斜线。way 是 -1 表示墙在左边。 */
export declare const wall: (id: string, x: number, y: number, way?: number, h?: number, more?: More) => Part[];
/** 一排往下的均布力。 */
export declare const rain: (id: string, x0: number, x1: number, y: number, h?: number, more?: More) => Part[];
export declare const LOADS: readonly Material[];
//# sourceMappingURL=kit-loads.d.ts.map