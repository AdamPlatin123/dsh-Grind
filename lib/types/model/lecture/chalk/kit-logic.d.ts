/** 逻辑式：读成一棵树、算真假、拆成一步步的中间列。离散数学写 p→q，数字电路写 A'B+C，都认。 */
export type Logic = {
    readonly op: 'var';
    readonly name: string;
} | {
    readonly op: 'not';
    readonly a: Logic;
} | {
    readonly op: 'and' | 'or' | 'xor' | 'if' | 'iff';
    readonly a: Logic;
    readonly b: Logic;
};
type Row = Readonly<Record<string, boolean>>;
/** `A'B+C` 是电路的写法，相乘省掉了符号；别的照逻辑的写法。 */
export declare const circuitStyle: (source: string) => boolean;
export declare function readLogic(source: string): Logic;
export declare function truth(one: Logic, row: Row): boolean;
export declare const namesIn: (one: Logic) => string[];
/** 写回式子，照原来那种写法。 */
export declare function wordLogic(one: Logic, circuit: boolean): string;
/** 从里到外一列列算出来的式子，一样的只算一次，最后一个就是整条。 */
export declare function piecesIn(one: Logic): Logic[];
export declare const rowsOf: (names: readonly string[]) => Row[];
/** 卡诺图圈 1：`m` 里 1 的位可以是随便，`v` 是剩下那些位的值。先找大块，再挑最少的几块盖住。 */
export interface Block {
    readonly mask: number;
    readonly value: number;
    readonly cells: readonly number[];
}
export declare function blocksOf(n: number, ones: readonly number[], free?: readonly number[]): Block[];
/** 一块对应的乘积项：`A′B`。整张图都是 1 时就是 1。 */
export declare const termOf: ({ mask, value }: Block, names: readonly string[]) => string;
export {};
//# sourceMappingURL=kit-logic.d.ts.map