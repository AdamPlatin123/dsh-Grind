import type { CourseExam } from '../../model/book/exam.js';
import type { BookPage, PageLine } from '../../model/book/types.js';
import type { Books } from './shelf.js';
/** 开课时带来的几份卷子。有一份找不到就是 undefined。 */
export declare function broughtExam(books: Books, ids: readonly string[]): Promise<CourseExam | undefined>;
export interface Missed {
    readonly book: string;
    readonly sheet: number;
    readonly starts: string;
    readonly topic: string;
}
/** 照导师说的把漏认的题补上，前一题的边也跟着让开。已有的题编号不变。找不到的写清楚是哪一条。 */
export declare function withMissed(books: Books, exam: CourseExam, missed: readonly Missed[]): Promise<{
    readonly exam: CourseExam;
    readonly placed: readonly {
        readonly id: string;
        readonly topic: string;
    }[];
    readonly issues: readonly string[];
}>;
/** 给导师看的一页卷子：每题开头写上它的编号。 */
export declare function numbered(exam: CourseExam, book: string, no: number, { lines }: BookPage): string;
/** 一题印着的字，一块一块的。白板上要圈的话，得在这几块里。 */
export declare function linesOn(books: Books, exam: CourseExam, id: string): Promise<{
    lines: PageLine[];
}[] | string>;
//# sourceMappingURL=exam.d.ts.map