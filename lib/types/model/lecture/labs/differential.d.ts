import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare function solution(p: Params, t: number): {
    x: number;
    y: number;
    slope: number;
    turn: number | undefined;
};
export declare function response(p: Params, t: number): {
    x: number;
    v: number;
    cross: number | undefined;
};
export declare const regime: (z: number, zh: boolean) => "无阻尼" | "Undamped" | "欠阻尼" | "Underdamped" | "过阻尼" | "Overdamped" | "临界阻尼" | "Critical damping";
export declare const models: Collection;
//# sourceMappingURL=differential.d.ts.map