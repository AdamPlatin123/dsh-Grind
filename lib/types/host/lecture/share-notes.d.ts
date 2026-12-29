/**
 * 「存下我的笔记」：整块讲完的白板，连同学习者自己写的画的，存成一个网页给自己看。
 *
 * 和发给别人的那种（`share.ts`）不一样：自己的回答、举手问的、圈过的都在，用到的书页也带上，因为是自己的书。
 * 对话编号、学习者开课时写的情况、听课记录还是不带，看笔记用不着。
 */
import type { Jot } from '../../model/lecture/jots.js';
import type { BookPage } from '../../model/book/types.js';
import type { BoardLook, LectureView, SavedNotes } from '../../model/lecture/types.js';
import type { Pictures } from './pictures.js';
/** 从书架上翻一页：字在哪，和画出来的那张图。 */
export interface Pages {
    page(id: string, no: number): Promise<BookPage | undefined>;
    picture(id: string, no: number): Promise<Buffer | undefined>;
}
export declare function notesOf({ lecture, segments }: LectureView, { jots, look, points, pictures, pages }: {
    readonly jots: readonly Jot[];
    readonly look: BoardLook;
    readonly points?: readonly string[] | undefined;
    readonly pictures: Pick<Pictures, 'read'>;
    readonly pages?: Pages | undefined;
}): Promise<SavedNotes>;
//# sourceMappingURL=share-notes.d.ts.map