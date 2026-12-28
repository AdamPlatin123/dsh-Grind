import type { LectureView } from '../lecture/types.js';
import type { Left } from './carry.js';
import type { Course, CourseView, LessonView, Quiz, QuizView } from './types.js';
export declare function quizView(quiz: Quiz): QuizView;
export interface CourseFacts {
    readonly course: Course;
    readonly quizzes: readonly Quiz[];
    /** 现在这一遍。 */
    readonly lectureOf: (lessonId: string) => LectureView | undefined;
    /** 重讲以前的那几遍，旧的在前。 */
    readonly pastOf?: ((lessonId: string) => readonly LectureView[]) | undefined;
}
/** 这一份只围着停下来的地方出。 */
export declare const isCheck: ({ questions }: Quiz) => boolean;
export declare function courseView({ course, quizzes, lectureOf, pastOf }: CourseFacts): CourseView;
/** 导师下一步做什么。`lecture` 是正开着的那一节在白板上的进度，`ahead` 是要提前备第一段的那一节。 */
export declare function courseHint(view: CourseView, lecture: LectureView | undefined, ahead?: string): string;
/** 这道题后来在每天回顾里答对了没有。答对了，就不再当成没弄懂的报给导师。 */
export type Settled = (lessonId: string, quizNo: number, index: number) => boolean;
export declare function courseSummary(view: CourseView, lecture: LectureView | undefined, today: string, ahead?: string, settled?: Settled, leftOf?: (lesson: LessonView) => Left | undefined): string;
//# sourceMappingURL=guide.d.ts.map