import { type BookPage, type Chapter } from '../../model/book/types.js';
export declare function epubBook(bytes: Uint8Array, filename: string): {
    name: string;
    pages: BookPage[];
    chapters: Chapter[];
};
//# sourceMappingURL=epub.d.ts.map