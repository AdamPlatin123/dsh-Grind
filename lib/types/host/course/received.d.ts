import type { SharedCourse } from '../../model/course/shared.js';
import type { Course, CourseView, Told } from '../../model/course/types.js';
import type { CourseBook } from '../../model/book/types.js';
/** 缺的那份资料找到了：是学习者的哪一本，页数差几张。 */
export interface Placed {
    readonly lack: string;
    readonly book: CourseBook;
    readonly apart: number;
}
/** 开始之前只问一句底子。 */
export declare function withLevel({ course, phase }: CourseView, told: Told): Partial<Course>;
export declare function received(sessionId: string, file: SharedCourse): Course;
export declare function withPlaced({ fromOther, books, plan }: Course, placed: readonly Placed[]): Partial<Course>;
//# sourceMappingURL=received.d.ts.map