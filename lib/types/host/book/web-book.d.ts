import type { Book, BookPage } from '../../model/book/types.js';
import type { Site } from '../web/site.js';
export declare function webBook({ title, url, by, parts }: Site, now?: Date): {
    readonly book: Book;
    readonly pages: BookPage[];
};
//# sourceMappingURL=web-book.d.ts.map