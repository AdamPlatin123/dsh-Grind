import { type Material } from './kit-types.js';
type XY = readonly [number, number];
/** 空心圆：外圈一圈、里圈倒着一圈，中间就空出来了。 */
export declare const hoop: (cx: number, cy: number, R: number, r: number) => XY[];
/** 解一组线性方程；解不出来就是 undefined。 */
export declare function solve(rows: readonly (readonly number[])[], right: readonly number[]): number[] | undefined;
interface Beam {
    fixed: boolean;
    a: number;
    b: number;
    P: readonly number[];
    at: readonly number[];
    q: number;
    from: number;
    to: number;
}
/** 梁的支反力、剪力和弯矩。荷载向下为正，弯矩下侧受拉为正。 */
export declare function beam({ fixed, a, b, P, at, q, from, to }: Beam): {
    A: number;
    B: number;
    M0: number;
    V: (x: number) => number;
    M: (x: number) => number;
};
/** 桁架：每根杆的轴力（拉为正）。 */
export declare function truss(nodes: readonly string[], bars: readonly string[], pin: string, roller: string, loads: readonly string[]): {
    joints: {
        name: string;
        x: number;
        y: number;
    }[];
    force: number[];
    RA: XY;
    RB: number;
} | string;
export interface Block {
    x: number;
    y: number;
    w: number;
    h: number;
    less: boolean;
}
/** 几块矩形拼成的截面：形心和两个形心轴惯性矩。 */
export declare function section(blocks: readonly Block[]): {
    A: number;
    x: number;
    y: number;
    Ix: number;
    Iy: number;
};
export declare const STRUCT: readonly Material[];
export {};
//# sourceMappingURL=kit-struct.d.ts.map