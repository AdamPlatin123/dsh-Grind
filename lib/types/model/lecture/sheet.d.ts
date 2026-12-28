import type { LessonSheet, Segment } from './types.js';
type Word = LessonSheet['words'][number];
/** `segments`：听到过的那几段。`points`：排课时说好要学的几点，导师没写学会了什么就用它。 */
export declare function sheetOf(segments: readonly Segment[], points?: readonly string[]): LessonSheet | undefined;
/** 名字里已经带着英文的，不再说一遍。 */
export declare const englishOf: ({ word, en }: Pick<Word, "word" | "en">) => string | undefined;
/** 笔记写成 Markdown：术语一张表，再是学会了什么和容易错的。 */
export declare function sheetMarkdown({ words, learned, careful }: LessonSheet, copy: {
    readonly word: string;
    readonly def: string;
    readonly learned: string;
    readonly careful: string;
}): string[];
export {};
//# sourceMappingURL=sheet.d.ts.map