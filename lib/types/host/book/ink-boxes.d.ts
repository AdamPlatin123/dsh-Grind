import type { InkBox } from '../../model/book/split.js';
import type { BookPage } from '../../model/book/types.js';
export declare function inkBoxesOfPng(png: Uint8Array, skipYTop?: number): InkBox[];
/** 已经画好的那几页各有哪些墨迹。一页都没画过就是 undefined。每页最上面都印着的校徽、横线不算哪一题的。 */
export declare function inkPagesOf(folder: string, pages: readonly BookPage[]): Promise<InkBox[][] | undefined>;
//# sourceMappingURL=ink-boxes.d.ts.map