import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare function precession(p: Params): {
    θ: number;
    c: number;
    s: number;
    I: number;
    J: number;
    B: number;
    C: number;
    H: number;
    radial: number;
    axial: number;
    rate: number;
    end: number;
    torque: number;
    issue: string;
    threshold: number;
};
export declare function whyTop(issue: string, zh: boolean): "" | "自转不够快，没有这种固定倾角的匀速进动。" | "Spin too small for steady precession at this tilt." | "轴水平时方程降为一次，需非零自转，只有一个有限解。" | "At 90° the linear equation needs spin and has one finite root." | "轴竖直，重力矩为 0，方位角没有定义。" | "Zero torque. Azimuth is not defined on the vertical axis.";
export declare const models: Collection;
//# sourceMappingURL=continuum.d.ts.map