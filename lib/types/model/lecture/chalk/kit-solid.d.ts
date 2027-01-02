import { type V3 } from './kit-space.js';
import { type Material } from './kit-types.js';
/** `"A1B"` 拆成一个个点的名字。A′ 和 A1 是一回事。 */
export declare const namesOf: (text: string) => string[];
type Turn = {
    kind: 'lines' | 'line and plane' | 'planes';
    angle: number;
};
/** 两样东西的夹角：两个字母是直线，三个以上是平面。 */
export declare const angleOf: (spots: Readonly<Record<string, V3>>, first: readonly string[], second: readonly string[]) => Turn;
/** 三个平面一起的秩：系数的、连右边一起的，和一个公共点、公共方向。 */
export declare const meet3: (rows: readonly (readonly number[])[]) => {
    r: number;
    ra: number;
    point?: V3;
    dir?: V3;
};
export declare const SOLID: readonly Material[];
export {};
//# sourceMappingURL=kit-solid.d.ts.map