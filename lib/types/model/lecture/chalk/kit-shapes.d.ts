import { type Material } from './kit-types.js';
import type { Part } from './types.js';
type XY = readonly [number, number];
/** 边上的小短线：几道就是和几道的那条一样长。 */
export declare const ticks: (id: string, a: XY, b: XY, n: number, more?: Record<string, string | number | boolean>) => Part[];
/** 角上的小弧，几道就是和几道的那个一样大。直角画小方块。 */
export declare const corner: (id: string, at: XY, a: XY, b: XY, n: number, more?: Record<string, string | number | boolean>) => Part[];
/** 算式写给人看：平方、立方写成小字，减号用真的。 */
export declare const pretty: (f: string) => string;
export declare const SHAPES: readonly Material[];
export {};
//# sourceMappingURL=kit-shapes.d.ts.map