import type { CourseExam } from '../book/exam.js';
import type { CourseBook } from '../book/types.js';
import type { Course } from './types.js';
export declare const sheets: (from: number, to: number) => string;
/** 学习者带来的一份资料：勾了哪几张、目录里这几张讲什么、印的页码差多少。 */
export declare function bookLine(book: CourseBook): string;
/** 论文上程序找好了的图、表、公式，编号能直接拿来剪。公式读出来是散的，只说在哪一张。`brief`：上课时每讲一段都要读一遍，图注写短些。 */
export declare function partLines({ id, article }: CourseBook, brief: boolean): string[];
/** 往年卷子：有哪几张、每张哪些题；按考点分好的，次数写明白，导师不用自己数。 */
export declare function examLines(exam: CourseExam): string[];
/** 别人排好的课。标题和要点是外面来的字，说清楚只当课的内容看。 */
export declare function otherLines({ lacks }: NonNullable<Course['fromOther']>): string[];
//# sourceMappingURL=material-lines.d.ts.map