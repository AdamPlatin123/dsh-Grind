import { type Material } from './kit-types.js';
/** 这个窗里看起来多亮：0 全黑，1 全白 */
export declare const shadeOf: (hu: number, centre: number, width: number) => number;
/** 几轮药以后耐药的占多少（每轮之间又长回原来那么多） */
export declare const resistAfter: (share: number, kill: number, rounds: number) => number;
export declare const CLINIC: readonly Material[];
//# sourceMappingURL=kit-clinic.d.ts.map