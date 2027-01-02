/** 数字电路：把任意逻辑式搭成门电路。先变成一张图，再一列列排、走直角线。 */
import { type Logic } from './kit-logic.js';
import { type Material } from './kit-types.js';
import type { Part } from './types.js';
export type Op = 'in' | 'not' | 'and' | 'or' | 'xor' | 'nand' | 'nor' | 'xnor';
/** 一个输入或者一个门。`from` 是它的几只脚接着谁。 */
export interface Gate {
    readonly op: Op;
    readonly from: readonly number[];
    readonly name: string;
    readonly rule: Logic;
}
export interface Net {
    readonly gates: readonly Gate[];
    readonly outs: readonly {
        readonly name: string;
        readonly of: number;
    }[];
}
type Point = readonly [number, number];
/** `F = AB + C` 这样的几行读成一张网。后面的式子可以用前面起过的名字；一样的式子只搭一次。 */
export declare function netOf(lines: readonly string[], only: string, most: number): Net | string;
export interface Plan {
    readonly cols: number;
    readonly at: ReadonlyMap<number, Point>;
    readonly outs: readonly {
        readonly name: string;
        readonly of: number;
        readonly at: Point;
    }[];
    readonly wires: readonly {
        readonly of: number;
        readonly points: readonly Point[];
        readonly upTo: number;
    }[];
    readonly joints: readonly {
        readonly of: number;
        readonly at: Point;
        readonly upTo: number;
    }[];
    readonly xs: readonly number[];
    readonly low: number;
    readonly high: number;
}
export declare const SIZE: {
    w: number;
    h: number;
};
/** 排版：每个门在它的输入右边一列，跨列的线在中间列占一行，所以线不会从门里穿过去。 */
export declare function planOf({ gates, outs }: Net): Plan;
/** 门的外形：国际通用的那套，或者国标的方框。 */
export declare function shape(id: string, op: Op, [x, y]: Point, square: boolean, named: boolean, more: Record<string, number | string | boolean>, z: (cn: string, en: string) => string): Part[];
export declare const GATES: readonly Material[];
/** 搭出来的电路和式子是不是同一回事，测试用。 */
export declare function sameAs({ gates, outs }: Net, lines: readonly string[]): boolean;
export {};
//# sourceMappingURL=kit-gates.d.ts.map