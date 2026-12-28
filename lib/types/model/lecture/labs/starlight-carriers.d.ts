import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare function bandState(p: Params, t: number): {
    phi: number;
    modes: {
        m: number;
        k: number;
        valence: boolean;
        pair: boolean;
        lower: number;
        upper: number;
        speed: number;
        chargeFlow: number;
    }[];
    level: (upper: boolean, x: number) => number;
    total: number;
    occupied: number;
    unit: number;
};
export declare const vtPerKelvin = 0.00008617333262145;
export declare function diode(p: Params, t: number): {
    V: number;
    thermal: number;
    I: (u: number) => number;
    current: number;
    sign: number;
    x: number;
    gap: number;
    progress: number;
    hole: number;
    from: number;
    electron: number;
};
export declare function channel(p: Params, t: number): {
    over: number;
    v: number;
    I: (u: number) => number;
    current: number;
    charge: (x: number) => number;
    regime: number;
};
export declare const carriers: Collection;
//# sourceMappingURL=starlight-carriers.d.ts.map