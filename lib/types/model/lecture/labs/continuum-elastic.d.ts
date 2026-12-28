import { type Params } from './lab-kit.js';
import type { Collection } from './definitions.js';
export declare function bending(p: Params, t: number): {
    b: number;
    h: number;
    L: number;
    E: number;
    I: number;
    area: number;
    force: number;
    axial: boolean;
    critical: number;
    slope: number;
    stress: number;
    strain: number;
    shortening: number;
    deflect: (x: number) => number;
    issue: string;
};
export declare function beamMessage(issue: string, zh: boolean): "" | "高跨比超过 0.1，细长梁假设不合适。" | "Depth/span exceeds 0.1. Slender beam assumption not used." | "达到屈曲临界力，直杆压缩公式不再预测形状。" | "Critical load reached. Straight compression cannot predict shape." | "端部斜率超过 0.1，小挠度近似停用。" | "Tip slope above 0.1. Small-deflection model stopped." | "应变超过 1%，停止线性近似。" | "Strain over 1%. Linear approximation stopped.";
export declare const deformation: Collection;
//# sourceMappingURL=continuum-elastic.d.ts.map