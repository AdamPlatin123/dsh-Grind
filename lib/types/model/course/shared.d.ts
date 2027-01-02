/**
 * 一门课存成一个文件发给别人，别人放进来就有同样的课。
 *
 * - 写进去的只有路线：课名、单元、每一节的标题、目标、要点、时长、第几天，和照着哪份资料的第几页。
 * - 不写进去：学习者的回答、错题、进度、聊天、讲法、本机的路径，还有书和卷子的文件。
 * - 书由收到的人放自己的那一份。编号由文件内容算，同一个文件直接认得出；不是同一个文件的，拿目录对页码，对不上就不用。
 * - 两边都用，不带 zod；格式的校验在 `schema.ts`。
 */
import type { Book, BookKind, Chapter, Span } from '../book/types.js';
import type { Locale } from '../lecture/types.js';
import type { Course, CourseKind, PlanLesson } from './types.js';
export declare const SHARED_FORMAT = "dsh-grind-course";
export declare const SHARED_VERSION = 1;
export declare const SHARED_CHAPTERS = 1000;
export declare const MOST_COURSE: number;
/** 这门课照着的一份资料：叫什么、有哪些章节、用了哪几页。没有正文。 */
export interface SharedBook {
    id: string;
    name: string;
    kind: BookKind;
    pages: number;
    shift?: number | undefined;
    chapters: Chapter[];
    picks: Span[];
    /** 这一份是论文。 */
    article?: true | undefined;
    /** 网上的课才有。 */
    url?: string | undefined;
}
/** `pages.book` 是 `books` 里的第几份，从 0 数起。 */
export interface SharedLesson extends Omit<PlanLesson, 'id' | 'pages' | 'exam'> {
    pages?: {
        book: number;
        from: number;
        to: number;
    } | undefined;
}
export interface SharedCourse {
    format: typeof SHARED_FORMAT;
    v: typeof SHARED_VERSION;
    topic: string;
    kind: CourseKind;
    locale: Locale;
    lessons: SharedLesson[];
    books?: SharedBook[] | undefined;
}
/** 收到的人还没放进来的一份资料，和哪几节要用它。 */
export interface Lack extends SharedBook {
    lessons: {
        id: string;
        from: number;
        to: number;
    }[];
}
/** 这门课是别人排的。`lacks` 是还缺的资料。 */
export interface FromOther {
    at: string;
    lacks: Lack[];
}
/** `topic`：学习者给这门课改过名字的，用改过的。 */
export declare function packCourse(course: Pick<Course, 'kind' | 'locale' | 'topic' | 'books' | 'plan' | 'fromOther'>, topic?: string): SharedCourse;
/** 放进来以后的样子：课号重新编，资料先都算缺，认出一份补一份。 */
export declare function unpackCourse({ topic, kind, locale, lessons, books }: SharedCourse, at: string): Pick<Course, 'topic' | 'kind' | 'locale' | 'lastLesson'> & {
    lessons: PlanLesson[];
    fromOther: FromOther;
};
/**
 * 手上这一份和原来那份差几张。同一个文件差 0 张；同一本书、扫描得不一样的，照目录算出差几张；不是同一本就没有。
 * `given`：学习者说「就是这一份」。目录认不出来的，张数一样才信。
 */
export declare function sheetsApart(was: SharedBook, now: Pick<Book, 'id' | 'pages' | 'chapters'>, given?: boolean): number | undefined;
export declare const shifted: (spans: readonly Readonly<Span>[], apart: number) => Span[];
//# sourceMappingURL=shared.d.ts.map