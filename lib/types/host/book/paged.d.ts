import type { Book, BookPage, Span } from '../../model/book/types.js';
interface Shelf {
    current(id: string): Promise<Book | undefined>;
    change(id: string, update: (book: Book) => Promise<Book | undefined>): Promise<Book | undefined>;
    put(file: string, data: string): Promise<void>;
    dir: () => string;
}
export declare class Paged {
    #private;
    private readonly shelf;
    private readonly extract;
    constructor(shelf: Shelf, extract?: (file: string, pages: readonly number[]) => Promise<import("./read.js").ReadReply>);
    path(id: string, no: number): string;
    cached(id: string, no: number): Promise<BookPage | undefined>;
    schedule(book: Book): void;
    cancel(id: string): void;
    set(id: string, state: 'reading' | 'paused' | 'stopped', chosen?: readonly Span[]): Promise<Book | undefined>;
    need(book: Book, numbers: readonly number[]): Promise<void>;
}
export {};
//# sourceMappingURL=paged.d.ts.map