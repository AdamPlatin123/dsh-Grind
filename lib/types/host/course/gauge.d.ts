import type { Block, Depth, Heap } from '../../model/course/gauge.js';
import type { GaugeArgs, PlanArgs } from '../../model/course/schema.js';
import type { Course, CourseView, LessonView } from '../../model/course/types.js';
/** 导师交来的题，理成存得下的样子。写歪的小地方直接改好，只有答案对不上选项才退回。 */
export declare function readBlocks({ exam }: Course, { blocks }: GaugeArgs): Block[];
export declare function askBlocks({ course, asking }: CourseView, args: GaugeArgs): Partial<Course>;
/** 答一块，也能回去改。 */
export declare const answerBlock: (view: CourseView, id: string, choice: number | null) => Partial<Course>;
export declare const moveBlock: (view: CourseView, id: string, to: Heap | "in" | "later") => Partial<Course>;
/** 后面的不答了。一题都没答的，没有结果可看，直接排课；速通的还要看一眼先过哪几块。 */
export declare function skipGauge({ course }: CourseView): Partial<Course>;
export declare function settleGauge(view: CourseView, more: string | undefined): Partial<Course>;
/** 复习的路线：每一节带哪几块、带多深。导师漏写深浅的，照那几块里忘得最多的算；不是复习的课不带这些。 */
export declare function walked(course: Course, lessons: PlanArgs['lessons']): PlanArgs['lessons'];
/** 排完课少带了哪几块。只请导师补一次。 */
export declare function leftBlocks({ course, lessons: now }: CourseView, lessons: PlanArgs['lessons']): string[];
/** 上课时说「快点」「慢点」：只换这一节带多深。 */
export declare function setPace({ course }: CourseView, lesson: LessonView, to: 'faster' | 'slower' | {
    readonly back: Depth | undefined;
}): Partial<Course>;
//# sourceMappingURL=gauge.d.ts.map