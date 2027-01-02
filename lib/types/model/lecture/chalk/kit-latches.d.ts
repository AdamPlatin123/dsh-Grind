import { type Material } from './kit-types.js';
/** 锁存器从 q、qn 出发，来了一组输入后停在哪。与非门的输入是低电平有效。 */
export declare function latchTo(nor: boolean, s: number, r: number, q: number, qn: number): [number, number];
export interface Plane {
    readonly vars: string[];
    readonly terms: string[];
    readonly outs: {
        name: string;
        terms: number[];
    }[];
}
/** `F1 = AB + A'C` 这样几行读成与阵列和或阵列；rom 时每个最小项一行。 */
export declare function planeOf(lines: readonly string[], rom: boolean): Plane | undefined;
export declare const holds: (term: string, values: ReadonlyMap<string, number>) => boolean;
/** 整数部分除，小数部分乘；小数最多算 8 位。 */
export declare function toBase(n: number, b: number): {
    down: {
        n: number;
        q: number;
        r: number;
    }[];
    up: {
        f: number;
        to: number;
        d: number;
    }[];
    text: string;
};
export declare const LATCHES: readonly Material[];
//# sourceMappingURL=kit-latches.d.ts.map