import { type Material } from './kit-types.js';
export declare const bondAt: (v: number) => readonly [string, string];
/** 休克尔：n 个碳的环，能量 α + 2β·cos(2πk/n)，从低到高。 */
export declare const levels: (n: number) => number[];
export declare const SPECTRA: readonly Material[];
//# sourceMappingURL=kit-spectra.d.ts.map