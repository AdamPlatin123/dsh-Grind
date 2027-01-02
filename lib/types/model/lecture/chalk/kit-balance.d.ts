import { type Material } from './kit-types.js';
export declare const heightAt: (sex: string, age: number) => readonly [number, number];
/** 血液的 pH：碳酸氢根和二氧化碳的比。 */
export declare const bloodPH: (co2: number, hco3: number) => number;
/** 0 代酸 1 呼酸 2 代碱 3 呼碱 4 正常 5 两边都有，互相抵着 6 混合 */
export declare function acidKind(co2: number, hco3: number): number;
export declare const BALANCE: readonly Material[];
//# sourceMappingURL=kit-balance.d.ts.map