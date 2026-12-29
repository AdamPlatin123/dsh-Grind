import type { Book, BookPage } from '../../model/book/types.js';
/** 国内老一点的 txt 多半是 GBK。 */
export declare function wordsOf(bytes: Uint8Array): string;
interface Line {
    readonly text: string; /** 标题，1 最大，最多 6。 */
    readonly level?: number | undefined;
}
export declare function markdownLines(text: string): Line[];
export declare const textLines: (text: string) => Line[];
/** `id` 由原文件的内容定，和别的资料一样。 */
export declare function textBook(bytes: Uint8Array, id: string, name: string, now?: Date): {
    readonly book: Book;
    readonly pages: BookPage[];
};
export {};
//# sourceMappingURL=notes.d.ts.map