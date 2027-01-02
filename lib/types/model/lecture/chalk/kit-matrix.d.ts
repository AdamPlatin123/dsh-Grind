import { type Material } from './kit-types.js';
/** 是个简单的分数就写成分数。 */
export declare const ratio: (v: number) => string;
/** 不换行的 LU，主元是 0 就停。 */
export declare function splitLU(a: readonly (readonly number[])[]): {
    L: number[][];
    U: number[][];
    steps: {
        row: number;
        from: number;
        by: number;
        U: number[][];
    }[];
    zero?: number;
};
/** 2×2 的两个实特征值和方向；没有两个方向就是 undefined。 */
export declare function eigenPair(a: readonly (readonly number[])[]): {
    value: number;
    way: [number, number];
}[] | undefined;
export declare const MATRIX: readonly Material[];
//# sourceMappingURL=kit-matrix.d.ts.map