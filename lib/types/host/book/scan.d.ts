import type { PageLine } from '../../model/book/types.js';
/** 认出来的字里常见的写法，换成书上印的那一种。拿不准的不改。 */
export declare const tidy: (text: string) => string;
/** Mac 认出来的，每行带着位置，先后不一定对。排成和 PDF 里读出来的一样。 */
export declare function scannedLines(seen: readonly PageLine[]): PageLine[];
/** 看文件开头认照片的格式，不看后缀。iPhone 拍的多半是 heic。 */
export declare function photoType(bytes: Uint8Array): 'jpg' | 'png' | 'heic' | 'webp' | null;
//# sourceMappingURL=scan.d.ts.map