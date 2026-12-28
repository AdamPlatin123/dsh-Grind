/**
 * 往年卷子：一份文件里有几张卷子，每张有哪些题，每题印在哪一块；题按考点分成几摞，每摞有几道。
 *
 * - 题是程序照题号认的，次数是程序数的。导师只说哪道题考的是什么，说漏了、说重了都退回去。
 * - 只说这几张卷子里出现过几次，不推下次考什么。
 * - 两边都用，不带 zod。认题号的那一段在 `split.ts`，只在宿主端用。
 */
import type { Locale } from '../lecture/types.js';
import type { Spot } from './find.js';
import type { Book, LessonPages } from './types.js';
/** 一题印在哪一张的哪一块。 */
export interface Cut extends Spot {
    page: number;
    /** 字到 `h` 为止。再往下到这么高的地方，可能还有这一题的图，画出来才知道。 */
    low?: number | undefined;
}
export interface FoundQuestion {
    /** 印的题号：「12」「二、3」。 */
    no: string;
    /** 从第几张的第几行开始，都照文件数：张从 1 数起，行从 0 数起。 */
    at: [page: number, line: number];
    cuts: Cut[];
    /** 卷子上印着这题几分。 */
    marks?: number | undefined;
    /** 开头几个字。 */
    start: string;
}
export interface FoundPaper {
    name?: string | undefined;
    from: number;
    to: number;
    questions: FoundQuestion[];
}
/** 一份文件里认出来的卷子。`likely`：看着像往年卷子，不像课本。 */
export interface FoundExam {
    likely: boolean;
    papers: FoundPaper[];
}
/** 课里的一道题。编号是卷子的字母加第几道：`b3`。`by`：程序没认出来，导师指给程序的。 */
export interface ExamQuestion extends FoundQuestion {
    id: string;
    by?: 'tutor' | undefined;
}
export interface ExamPaper {
    key: string;
    book: string;
    name: string;
    from: number;
    to: number;
    questions: ExamQuestion[];
}
/** 一个考点，和考它的题。`pages`：课本上讲它的那几张。 */
export interface ExamTopic {
    id: string;
    name: string;
    questions: string[];
    pages?: LessonPages | undefined;
}
/** 一门课带着的几张卷子。 */
export interface CourseExam {
    files: Pick<Book, 'id' | 'name' | 'kind' | 'pages'>[];
    papers: ExamPaper[];
    /** 按考点分好的几摞。导师还没分就没有。 */
    topics?: ExamTopic[] | undefined;
    /** 导师看过，说不是题的。 */
    aside?: string[] | undefined;
    /** 学习者说要复习的那几摞。还没挑就没有。 */
    picked?: string[] | undefined;
}
/** 一门课最多几张卷子：一份文件里可能装订着好几年的。 */
export declare const MAX_PAPERS = 26;
export declare const keyOf: (at: number) => string;
export declare const questionsOf: ({ papers }: Pick<CourseExam, "papers">) => ExamQuestion[];
export declare const paperOf: ({ papers }: Pick<CourseExam, "papers">, id: string) => ExamPaper | undefined;
export declare function questionOf(exam: Pick<CourseExam, 'papers'>, id: string): {
    readonly paper: ExamPaper;
    readonly question: ExamQuestion;
} | undefined;
/** 一摞：几道题、出现在哪几张卷子里、印着的分加起来多少。有一题没印分，就不加。 */
export interface Pile {
    readonly topic: ExamTopic;
    readonly times: number;
    readonly papers: readonly string[];
    readonly marks: number | undefined;
    readonly picked: boolean;
}
export declare function pilesOf(exam: CourseExam): Pile[];
/** 没放进任何一摞的题。 */
export declare function looseOf(exam: CourseExam): ExamQuestion[];
/** 一张卷子叫什么：每张的年份都不一样，说年份就够；不然用它自己的名字。 */
export declare function paperName({ papers }: Pick<CourseExam, 'papers'>, { key, name }: Pick<ExamPaper, 'key' | 'name'>, locale?: Locale, most?: number): string;
/** 「第 12 题」「第二大题第 3 题」。没印题号的，照它是第几道说。 */
export declare function questionNo(id: string, no: string, locale?: Locale): string;
export declare function questionName(exam: Pick<CourseExam, 'papers'>, id: string, locale?: Locale): string;
//# sourceMappingURL=exam.d.ts.map