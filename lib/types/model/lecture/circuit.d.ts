/**
 * 一节电池、一到三个灯泡。电流和亮度按欧姆定律算，不由导师说。
 * 简化的地方只有两处：灯泡的电阻当作不变，电池和电线不算电阻。图下面会写明。
 */
import type { CircuitAction, Locale, Wiring } from './types.js';
export interface CircuitState {
    readonly wiring: Wiring;
    readonly volts: number;
    /** 拧下来的灯，从 1 数起。 */
    readonly out: readonly number[];
    readonly closed: boolean;
}
export interface Lamp {
    readonly amps: number;
    /** 和「电池上只接它一个」比，有几成亮（按功率）。 */
    readonly share: number;
}
export declare const circuitStart: ({ wiring, volts, out }: CircuitAction) => CircuitState;
export declare function solve(ohms: readonly number[], { wiring, volts, out, closed }: CircuitState): {
    readonly lamps: readonly Lamp[];
    readonly total: number;
};
/** 0 不亮，1 比单独接它一个时暗，2 一样亮。 */
export declare const levelOf: ({ share }: Pick<Lamp, "share">) => 0 | 1 | 2;
/** 学习者给每个灯猜的亮度，和算出来的比。拧下来的不用猜。 */
export declare function sayCircuit(action: CircuitAction, guess: readonly number[], locale: Locale): {
    readonly close: boolean;
    readonly text: string;
};
//# sourceMappingURL=circuit.d.ts.map