import { type Material } from './kit-types.js';
type C = readonly [number, number];
/** 短路处的电流：三相、单相接地、两相、两相接地，标幺值。 */
export declare function faultOf(how: string, X1: number, X2: number, X0: number, E: number): {
    I1: number;
    I: number;
};
/** π 形线路：知道末端，倒推首端。电压是线电压 kV，功率 MW、Mvar。 */
export declare function sendEnd(r: number, x: number, b: number, len: number, U2: number, P: number, Q: number): {
    U1: C;
    I2: C;
    loss: number;
    charge: number;
};
export interface Branch {
    a: number;
    b: number;
    r: number;
    x: number;
}
/** 牛顿法算潮流：1 号母线电压 1∠0，别的母线给出用掉的 P、Q（标幺）。算不拢返回 undefined。 */
export declare function flowOf(n: number, lines: readonly Branch[], loads: readonly C[]): {
    V: C[];
    flows: {
        from: C;
        to: C;
    }[];
} | undefined;
export declare const GRID: readonly Material[];
export {};
//# sourceMappingURL=kit-grid.d.ts.map