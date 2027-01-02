import { type Material } from './kit-types.js';
/** 带词头的量：0.0021 V 写成 2.1 mV。 */
export declare const metric: (v: number, unit: string) => string;
/** 6.24×10¹⁸ 这样写。 */
export declare const powers: (v: number) => string;
export interface Point {
    readonly q: number;
    readonly x: number;
    readonly y: number;
}
export declare const pointsOf: (list: readonly string[]) => Point[] | undefined;
/** nC、m：电势 V，电场 V/m。 */
export declare const potential: (all: readonly Point[], x: number, y: number) => number;
export declare const field: (all: readonly Point[], x: number, y: number) => [number, number];
export declare const CHARGE: readonly Material[];
//# sourceMappingURL=kit-charge.d.ts.map