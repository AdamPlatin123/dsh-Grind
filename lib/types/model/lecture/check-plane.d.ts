/** 坐标平面上的箭头写得对不对：坐标和组合二选一，提到的别的箭头要已经在图上。 */
import type { Action, PlaneVector } from './types.js';
/** 每张平面上现在有哪些箭头。 */
export type PlaneNames = Map<string, PlaneVector[]>;
export declare function noteVector(planes: PlaneNames, action: Action): void;
export declare function planesOf(actions: readonly Action[]): PlaneNames;
/** `others` 按画上去的顺序排。已经在图上的箭头只能用排在它前面的，免得两支箭头互相等。 */
export declare function checkVector(vector: PlaneVector, others: readonly PlaneVector[]): string[];
//# sourceMappingURL=check-plane.d.ts.map