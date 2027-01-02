import { type Material } from './kit-types.js';
/** 三种接法的放大倍数、输入输出电阻；电阻用 Ω，电流用 mA。 */
export declare function stageOf(how: string, I: number, beta: number, R: number, rb: number): {
    rbe: number;
    A: number;
    Ri: number;
    Ro: number;
};
/** 积分或微分电路一点点算过去，碰到电源就停住。 */
export declare function reshape(how: string, shape: string, RC: number, U: number, T: number, rail: number): {
    t: number;
    u: number;
    o: number;
}[];
export declare const AMPS: readonly Material[];
//# sourceMappingURL=kit-amps.d.ts.map