import { type Material } from './kit-types.js';
/** 分数次幂：奇数次根在负半边也有值。 */
export declare const powerOf: (text: string) => {
    y: string;
    from: number;
} | undefined;
/** `"x+2 on [-3,0)"` 读成一段。 */
export declare const pieceOf: (text: string) => {
    f: string;
    a: number;
    b: number;
    left: boolean;
    right: boolean;
} | undefined;
/** 三个条件解一个三角形。两边和其中一边的对角可能有两个。 */
export declare const solveTriangle: (v: Record<"a" | "b" | "c" | "A" | "B" | "C", number>) => {
    a: number;
    b: number;
    c: number;
    A: number;
    B: number;
    C: number;
}[];
export declare const SCHOOL: readonly Material[];
/** 一串点写成 `"x y"`。 */
export declare const spotsOf: (list: readonly string[]) => [number, number][];
//# sourceMappingURL=kit-school.d.ts.map