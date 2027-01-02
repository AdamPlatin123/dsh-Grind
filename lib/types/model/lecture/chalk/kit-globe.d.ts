import type { Spot } from './kit-sketch.js';
import type { Part } from './types.js';
export interface Sheet {
    readonly lon: readonly [number, number];
    readonly lat: readonly [number, number];
    readonly wide: number;
    readonly high: number;
    readonly y?: number;
}
/** 整张世界地图，宽 8.8 格。 */
export declare const WHOLE: Sheet;
/** 经纬度落在图上哪儿。西经可以写负数。 */
export declare const spotOn: (s: Sheet, lon: number, lat: number) => Spot;
/** 陆地和图框。 */
export declare const world: (s?: Sheet, tone?: string) => Part[];
//# sourceMappingURL=kit-globe.d.ts.map