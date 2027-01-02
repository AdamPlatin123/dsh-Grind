import { type Material } from './kit-types.js';
export declare const keyFor: (d: number) => readonly [number, number, number, number];
/** 滚动轴承代号后两位管内径。 */
export declare const boreOf: (code: string) => number;
/** 空间直线属于哪一种 */
export declare const lineKind: (a: readonly number[], b: readonly number[]) => number;
export declare const SHEET: readonly Material[];
//# sourceMappingURL=kit-sheet.d.ts.map