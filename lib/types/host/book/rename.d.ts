import type { Book, BookPage } from '../../model/book/types.js';
interface Own {
    readonly book: Book;
    readonly pages: readonly BookPage[];
}
/** `change`：改存着的这一份。回 undefined 是不改。 */
export declare function renamed(had: Book, change: (next: (own: Own) => {
    book: Book;
    pages: BookPage[];
} | undefined) => Promise<{
    readonly book: Book;
} | undefined>): Promise<Book>;
export {};
//# sourceMappingURL=rename.d.ts.map