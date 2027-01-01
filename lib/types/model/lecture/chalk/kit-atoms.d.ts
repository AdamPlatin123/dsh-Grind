import { type Material } from './kit-types.js';
export declare const ELEMENTS: string[];
/** 前 36 号每个亚层几个电子。铬、铜把 4s 的一个挪给 3d。 */
export declare function fill(Z: number): [string, number][];
/** 各层电子数；离子先从最外层失去，再往最外层添。 */
export declare function shells(Z: number, charge: number): number[];
export declare const ATOMS: readonly Material[];
//# sourceMappingURL=kit-atoms.d.ts.map