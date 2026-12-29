import type { Circuit, Fault, Layout, Pair, Part } from './plan.js';
export interface Reading {
    volts: number;
    amps: number;
    watts: number;
}
export interface Solved {
    ok: true;
    graph: Layout;
    source: Part;
    total: number;
    /** 每个接线端所在的等电位导线组和电位，电源负端为 0。 */
    group: Record<string, string>;
    volts: Record<string, number>;
    part: Record<string, Reading>;
    /** 与 graph.leads 逐段对应，不拿支路电流代替整条母线的电流。 */
    wire: number[];
}
export declare function givenErrors(d: Circuit): Pair[];
export declare function solveDC(d: Circuit): Solved | Fault;
export declare function measured(d: Circuit, s: Solved): number | undefined;
/** 在图上的一个实心接点对账。电位相同的两个接点未必分走同样的电流，不能用整条母线代替。 */
export interface Arm {
    side: 'left' | 'right' | 'up' | 'down';
    /** 沿这条线流入接点为正，流出为负。 */
    incoming: number;
}
export declare function junction(d: Circuit, s: Solved, at: string): Arm[];
//# sourceMappingURL=solve.d.ts.map