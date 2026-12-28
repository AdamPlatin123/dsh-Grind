/** 勾目录：勾一章就是勾它下面的几节；勾好的章节算成要学的页。纯函数，两边都用。 */
import type { DraftBook } from './textbook.js';
import type { Book, Chapter, CourseBook, Span } from './types.js';
/** 目录里的一章，带着它的几节。`at` 是它在目录里排第几。 */
export interface Branch {
    readonly at: number;
    readonly chapter: Chapter;
    readonly subs: readonly {
        readonly at: number;
        readonly chapter: Chapter;
    }[];
}
export declare function branchesOf(chapters: readonly Chapter[]): Branch[];
export declare const allLeaves: (chapters: readonly Chapter[]) => number[];
export type Ticked = 'all' | 'some' | 'none';
export declare function tickedOf(branch: Branch, chosen: ReadonlySet<number>): Ticked;
/** 点一下一章或一节：没勾满就勾满，勾满了就全去掉。 */
export declare function toggled(chapters: readonly Chapter[], chosen: readonly number[], at: number): number[];
/** 勾满一整章，就从这一章的开头算起，章首那几句引言也在里面。 */
export declare function picksOf({ chapters }: Pick<Book, 'chapters'>, chosen: readonly number[]): Span[];
/** 只勾了一章时，这一章叫什么。勾了几章，或者只勾了其中几节，就没有。 */
export declare function onlyChapter({ chapters }: Pick<Book, 'chapters'>, chosen: readonly number[]): string | undefined;
/** 导师读不出勾选的页时，还原点排课时的选项，学生可以换章或在原地认字。 */
export declare function draftOf({ id, chapters, picks }: CourseBook): DraftBook;
//# sourceMappingURL=pick.d.ts.map