import { type Material } from './kit-types.js';
type XY = readonly [number, number];
interface Rock {
    name: string;
    poly: XY[];
    tone: string;
}
export interface Scene {
    rocks: Rock[];
    gaps: XY[][];
    what: string;
}
/** 照先后把一段地质历史演一遍：沉积、倾斜、侵蚀、侵入、断层。 */
export declare function history(events: readonly string[]): Scene[] | string;
/** 等高线：一圈圈连好的折线。 */
export declare function contours(f: (x: number, y: number) => number, level: number, W: number, H: number, n?: number): XY[][];
/** 标准大气在某个高度的温度。 */
export declare const airAt: (km: number) => number;
export declare const EARTH: readonly Material[];
export {};
//# sourceMappingURL=kit-earth.d.ts.map