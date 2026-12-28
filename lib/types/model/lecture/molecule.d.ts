/**
 * 三个原子的分子。键长（皮米）和夹角（度）是实验值，全部取自 NIST 的 CCCBDB（第 22 版），图按它画，导师改不了。
 * 只收平面上画得准的；甲烷、氨那种立体的画在纸上就走样了，不放进来。
 */
import type { Formula, Locale, MoleculeAction } from './types.js';
export type Atom = 'H' | 'C' | 'N' | 'O' | 'S';
export interface Molecule {
    readonly name: Readonly<Record<Locale, string>>;
    /** 带下标的写法。 */
    readonly formula: string;
    readonly center: Atom;
    readonly outer: Atom;
    readonly length: number;
    readonly angle: number;
    /** 1.5：两根键一样长，介于单键和双键之间。 */
    readonly order: 1 | 1.5 | 2;
    /** 中间那个原子上没拿来成键的电子，一团一个数：2 是一对，1 是落单的一个。 */
    readonly spare: readonly (1 | 2)[];
    /** 电子更靠近谁，谁就偏负。 */
    readonly negative: 'center' | 'outer';
}
export declare const MOLECULES: Readonly<Record<Formula, Molecule>>;
/** 共价半径，皮米。画的时候按比例缩小，只用来比谁大谁小。 */
export declare const RADII: Readonly<Record<Atom, number>>;
export declare const ELEMENTS: Readonly<Record<Atom, Readonly<Record<Locale, string>>>>;
/** 两边原子各在哪个方向（度，0 朝右，90 朝下）。开口朝下摆。 */
export declare const placed: ({ angle }: Pick<Molecule, "angle">, middle?: number) => readonly [number, number];
/** 两个方向之间张开多少度，0 到 180。 */
export declare function spread(a: number, b: number): number;
/** 张开的那一侧朝哪。摆成一条直线时两侧都行，挑朝下的。 */
export declare function middleOf(a: number, b: number): number;
/** 学习者摆的两个方向，和真的比。 */
export declare function sayMolecule({ formula }: MoleculeAction, [a, b]: readonly number[], locale: Locale): {
    readonly close: boolean;
    readonly text: string;
};
//# sourceMappingURL=molecule.d.ts.map