import type { CourseExam } from '../../model/book/exam.js';
import type { CourseBook } from '../../model/book/types.js';
import type { PlanArgs } from '../../model/course/schema.js';
import type { Course, CourseView, PlanLesson } from '../../model/course/types.js';
export declare class CourseError extends Error {
    readonly code: 'not-found' | 'conflict' | 'invalid-input';
    constructor(code: 'not-found' | 'conflict' | 'invalid-input', message: string);
}
/** 照着资料排的课：每节的页码要在学习者勾的范围里。 */
export declare function checkPages(books: readonly CourseBook[] | undefined, lessons: PlanArgs['lessons'], lookup: boolean): void;
/** 照着往年卷子排的课：学习者挑的每个考点都要有一节讲到，没挑的不排。 */
export declare function checkTopics(exam: CourseExam | undefined, lessons: PlanArgs['lessons'], kept: readonly PlanLesson[]): void;
/** 普通新课须有一轮真实摸底。新手、学生明确跳过、选过考点或已存在的路线仍可按原入口排课。 */
export declare function requireIntake({ course, asking, phase }: CourseView): void;
/** 仅来自学生按钮。未答不写成自述。过期按钮不能跳过后来收到的另一批题。 */
export declare function skipRemaining({ course, asking, phase }: CourseView, roundId: string | undefined, answers: (string | null)[]): Partial<Course>;
/** 导师第一次排课的内容约束。估时不足与日期冲突另在可修改的草稿上显示。 */
export declare function checkStart(view: CourseView, lessons: PlanLesson[]): void;
//# sourceMappingURL=guards.d.ts.map