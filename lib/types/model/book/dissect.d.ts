/**
 * 把一篇论文拆开：叫什么、有哪几节、图和表和公式印在哪一块。全是纯函数，只在宿主端用。
 *
 * - 只看字在哪，不看图。图注说「图 1」，图就在图注和它上面那段正文之间；表题下面到正文之前是表。
 * - 公式照右边的编号「(3)」认，上下到正文为止，分子、分母、上下标都在里面。
 * - 认不准的宁可多带一点空白，不把图切掉一半。没编号的公式、算法框，导师自己说从哪句剪到哪句（`between`）。
 */
import type { FoundArticle } from './article.js';
import type { Cut } from './exam.js';
import type { Mark } from './outline.js';
import type { BookPage, PageLine } from './types.js';
/** 比这厚的不拆：多半是一本书。 */
export declare const MOST_PAGES = 260;
/** 论文里的一节节。编号要一个接一个：1 后面找 2，3 里面找 3.1、3.2，正文里列的几条不算。 */
export declare function sectionsOf(pages: readonly BookPage[]): Mark[];
/** 拆开一篇。`sure`：学习者说了这是论文，看着不像也照拆。 */
export declare function dissect(pages: readonly BookPage[], sure?: boolean): FoundArticle;
/** 导师自己说从哪句剪到哪句：没编号的公式、算法框、摘要里的一句话。说不通就写清原因。 */
export declare function between(page: BookPage, no: number, from: string, to?: string): Cut | string;
/** 剪下来的一块里印着哪几行字。 */
export declare const linesIn: ({ lines }: Pick<BookPage, "lines">, { x, y, w, h, low }: Cut) => PageLine[];
//# sourceMappingURL=dissect.d.ts.map