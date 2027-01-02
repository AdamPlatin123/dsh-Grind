import { type Material } from './kit-types.js';
import type { Part } from './types.js';
type Spot = readonly [number, number];
type More = Record<string, string | number | boolean>;
export declare const only: (k: number, last: number) => Record<string, number>;
/** 从第 a 步到第 b 步看得见。 */
export declare const span: (a: number, b: number, last: number) => Record<string, number>;
/** 一个分子：原子写在哪儿，哪两个连着（- 单键，= 双键，# 三键，~ 虚线）。 */
export type Atoms = Readonly<Record<string, readonly [number, number, string, string?]>>;
export declare function mol(id: string, atoms: Atoms, bonds: string, more?: More): Part[];
/** 弯箭头：一对电子从哪儿挪到哪儿。 */
export declare const push: (id: string, [x, y]: Spot, [x2, y2]: Spot, bend: number, more?: More) => Part;
export declare const ELECTRONS: readonly Material[];
export {};
//# sourceMappingURL=kit-electrons.d.ts.map