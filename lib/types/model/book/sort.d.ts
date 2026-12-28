import type { CourseExam } from './exam.js';
import type { LessonPages } from './types.js';
export interface Sorting {
    readonly topics: readonly {
        readonly name: string;
        readonly questions: readonly string[];
        readonly pages?: LessonPages | undefined;
    }[];
    readonly aside?: readonly string[] | undefined;
}
export declare function sortIssues(exam: CourseExam, { topics, aside }: Sorting): string[];
/** 照导师分的放好。编号不对的、写重的不要；漏掉的留在外面，界面上看得见。 */
export declare function sorted(exam: CourseExam, { topics, aside }: Sorting): CourseExam;
/** 学习者说这题放错了，换一摞。`to` 是空的，就是「这不是一道题」。 */
export declare function moved(exam: CourseExam, id: string, from: string | undefined, to: string | undefined): CourseExam | undefined;
export declare const leftOver: (exam: CourseExam) => string[];
//# sourceMappingURL=sort.d.ts.map