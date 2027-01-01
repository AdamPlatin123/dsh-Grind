import { type Material } from './kit-types.js';
/** 一次给药以后 t 小时的血药浓度；ka 是无穷大就是静脉推注。 */
export declare const level: (t: number, peak: number, ke: number, ka: number) => number;
/** SIR：每天走 20 小步。返回每天的易感、感染、康复比例。 */
export declare function spread(r0: number, days: number, immune: number, long: number): [number, number, number][];
/** 生存曲线：`12` 是死亡，`15+` 是失访。 */
export declare function kaplan(times: readonly string[]): {
    steps: {
        t: number;
        s: number;
        lost: boolean;
    }[];
    median?: number;
};
export declare const DOSE: readonly Material[];
//# sourceMappingURL=kit-dose.d.ts.map