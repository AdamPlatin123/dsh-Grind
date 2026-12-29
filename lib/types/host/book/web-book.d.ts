import type { Book, BookPage, Chapter } from '../../model/book/types.js';
import type { Row } from '../web/page.js';
import type { Site } from '../web/site.js';
/** 一章一章的字排成一段一段，附上目录。网页和 Markdown 都用它。 */
export declare function layOut(parts: readonly {
    readonly title: string;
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