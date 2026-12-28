/** 把一节节课归成几个单元。两边都用，全是纯函数。 */
import type { PlanLesson } from './types.js';
type Row = Pick<PlanLesson, 'unit' | 'kind' | 'title'>;
export interface Unit<T> {
    /** 没有名字时只写「第几单元」；整门课只有一个没名字的单元，就不用分。 */
    readonly name: string | undefined;
    readonly lessons: readonly T[];
    /** 这个单元的第一节，是整门课的第几节，从 0 数起。 */
    readonly from: number;
}
/** 课不多时不用分单元。 */
export declare const UNIT_FREE = 4;
/**
 * 导师写了单元名，就按名字归；同名的挨在一起才算一个单元。
 * 以前排的课没有单元名：每次测试收住一个单元，名字从测试的标题里找，比如「阶段测验一：向量和方程组」。
 */
export declare function unitsOf<T extends Row>(lessons: readonly T[]): Unit<T>[];
/** 换了日子或顺序以后，落在别的单元中间的那一节，跟着前一节走，一个单元不会被切成两半。 */
export declare function tidyUnits<T extends Row>(lessons: readonly T[]): T[];
export {};
//# sourceMappingURL=units.d.ts.map