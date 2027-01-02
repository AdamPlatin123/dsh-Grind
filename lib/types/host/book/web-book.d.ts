import type { Book, BookPage, Chapter } from '../../model/book/types.js';
import type { Row } from '../web/page.js';
import type { Site } from '../web/site.js';
/** 正文没有目录，只认「第三章」「Chapter 3」这样自己占一行的。 */
export declare const CHAPTER: RegExp;
/** 一章一章的字排成一段一段，没有传标题时只分页，EPUB 沿用书里的目录。 */
export declare function layOut(parts: readonly {
    readonly title?: string;
    readonly rows: readonly Row[];
}[]): {
    readonly pages: BookPage[];
    readonly chapters: Chapter[];
};
export declare function webBook({ title, url, by, parts }: Site, now?: Date): {
    readonly book: Book;
    readonly pages: BookPage[];
};
//# sourceMappingURL=web-book.d.ts.map