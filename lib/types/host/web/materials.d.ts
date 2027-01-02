import type { Book } from '../../model/book/types.js';
import type { Ask } from '../ask-model.js';
import type { Books } from '../book/shelf.js';
import { bytesAt } from '../textbooks/public-web.js';
import type { Hit } from './deepseek.js';
import type { Reader } from './site.js';
export declare const WANTS: readonly ["syllabus", "exam"];
export type Want = (typeof WANTS)[number];
type Locale = 'zh' | 'en';
export interface Offered {
    readonly id: string;
    readonly as: Want;
    readonly title: string;
    readonly url: string;
    readonly about: string;
    readonly date?: string | undefined; /** 能直接下载的文件。 */
    readonly file: boolean;
}
/** `missed`：哪一类没搜成。`picked`：是模型挑的，还是程序排的。 */
export interface Gathered {
    readonly hits: readonly Offered[];
    readonly missed: readonly Want[];
    readonly picked: boolean;
}
/** 真正发出去的那两句。界面上照原样给他看。 */
export declare function queriesOf(words: string, locale: Locale): {
    readonly as: Want;
    readonly query: string;
}[];
/** 核对过出处的教材，不联网、不花钱。认不出是哪一科就没有。 */
export declare const booksFor: (words: string, locale: Locale) => {
    readonly title: string;
    readonly author: string;
    readonly url: string;
    readonly access: string;
}[];
interface Found {
    readonly no: number;
    readonly hits: readonly Hit[];
}
export declare function gather(words: string, locale: Locale, { search, ask }: {
    readonly search: (query: string) => Promise<Found>;
    readonly ask?: Ask | undefined;
}): Promise<Gathered>;
/** 他勾了的一条放进书架。`role`：这一份当往年卷用，不用程序再猜。 */
export declare function bring(books: Books, hit: Hit, as: Want, signal: AbortSignal, { read, download }?: {
    readonly read?: Reader | undefined;
    readonly download?: typeof bytesAt | undefined;
}): Promise<{
    readonly book: Book;
    readonly role?: 'exam';
}>;
export {};
//# sourceMappingURL=materials.d.ts.map