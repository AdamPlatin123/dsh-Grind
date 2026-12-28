import type { Gray } from '../../model/book/ink.js';
export declare function grayOf(png: Uint8Array): Gray | undefined;
/** 一个点占 `step` 格的一张图，写成 PNG。 */
export declare function pngFile(w: number, h: number, step: number, data: Uint8Array): Buffer;
/** 顺时针转这么多度，字就正了。 */
export type Turn = 90 | 180 | 270;
export declare function turnedPng(png: Uint8Array, turn: Turn): Buffer | undefined;
//# sourceMappingURL=png.d.ts.map