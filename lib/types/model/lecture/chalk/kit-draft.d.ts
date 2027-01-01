import { type Material } from './kit-types.js';
type XY = readonly [number, number];
export declare const rowsOf: (stack: readonly string[]) => number[][];
/** 两根正交圆柱的相贯线在主视图上的样子（竖的半径 a，横的半径 b，取上半边）。 */
export declare const meet: (a: number, b: number) => XY[];
export declare const DRAFT: readonly Material[];
export {};
//# sourceMappingURL=kit-draft.d.ts.map