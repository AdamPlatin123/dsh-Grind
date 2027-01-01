import { type Material } from './kit-types.js';
/** 某个温度下的平衡压强，写成 lg p。 */
export declare function edge(of: string, t: number): number;
export declare function phaseAt(of: string, t: number, kPa: number): number;
/** 加热时间线：几段各吸多少热。m 用 kg，答案用 kJ。 */
export declare const STEPS: (m: number, from: number, to: number, ice?: boolean) => {
    kJ: number;
    t: number;
}[];
interface Cold {
    readonly ice: boolean;
    readonly m2: number;
    readonly T2: number;
    readonly c2: number;
}
/** 冷热放在一起：交换了多少热（J）、最后几度、冰还剩几克。 */
export declare function meet({ ice, m1, T1, c1, m2, T2, c2 }: Cold & {
    readonly m1: number;
    readonly T1: number;
    readonly c1: number;
}): {
    Q: number;
    T: number;
    left: number;
};
/** 一段气体过程：终点、做功、内能、吸热。kPa·L 就是 J。 */
export declare function gasRun(how: string, p1: number, V1: number, V2: number, p2: number, gamma: number): {
    V: number;
    P: number;
    W: number;
    dU: number;
    Q: number;
};
export declare const HEAT: readonly Material[];
/** 麦克斯韦等面积：气液共存时的压强和两边的体积。 */
export declare function shared(T: number): {
    p: number;
    a: number;
    b: number;
};
export {};
//# sourceMappingURL=kit-heat.d.ts.map