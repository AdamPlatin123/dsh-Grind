/** 测试用的一篇小论文，自己编的，4 张：第 2 张往后分两栏。图没有字，靠图注找；公式靠右边的编号找。 */
import { join } from 'node:path'

import { Books } from '../../src/host/book/shelf.js'
import type { Book, BookPage, PageLine } from '../../src/model/book/types.js'
import { fakeOffice, readsAs } from './shelf.js'

const H = 0.013
/** 一栏里的一行正文，占满这一栏。 */
const row = (y: number, text: string, left: boolean, h = H): PageLine => ({ y, h, runs: [[left ? 0.08 : 0.52, 0.4, text]] })
/** 短的一行：小标题、图注的最后一行。 */
const short = (y: number, text: string, left: boolean, h = H, w = 0.2): PageLine => ({ y, h, runs: [[left ? 0.08 : 0.52, w, text]] })
const SAYS = ['We compare every word with every other word and keep what matters', 'so that a word far away can still change how this one is read', 'and the cost grows with the square of the length of the input', 'which is why the step is kept as small as it can possibly be']
const body = (from: number, to: number, left: boolean): PageLine[] => Array.from({ length: Math.round((to - from) / 0.016) }, (_, i) => row(from + i * 0.016, SAYS[i % SAYS.length]!, left))
/** 一张纸：先左边一栏，再右边一栏，和 PDF 里读出来的顺序一样。 */
export const page = (...lines: PageLine[]): BookPage => ({ w: 612, h: 792, lines: [...lines].sort((a, b) => (a.runs[0]![0] < 0.5 ? 0 : 1) - (b.runs[0]![0] < 0.5 ? 0 : 1) || a.y - b.y) })
const wide = (y: number, text: string, h: number, x = 0.2, w = 0.6): PageLine => ({ y, h, runs: [[x, w, text]] })
export const TITLE = 'Reading Far Away Words Without Paying For All of Them'
export const ARTICLE: BookPage[] = [
  page(wide(0.06, TITLE, 0.024), wide(0.1, 'A. Tester and B. Tester', H, 0.35, 0.3), short(0.14, 'Abstract', true, 0.016, 0.1), ...body(0.17, 0.4, true), short(0.42, '1 Introduction', true, 0.016), ...body(0.45, 0.92, true), ...body(0.17, 0.92, false)),
  page(
    ...body(0.06, 0.2, true), short(0.23, '2 The comparison step', true, 0.016), ...body(0.26, 0.4, true),
    { y: 0.43, h: H, runs: [[0.16, 0.2, 'y = softmax(QK / d) V'], [0.455, 0.025, '(1)']] }, ...body(0.47, 0.92, true),
    short(0.3, 'Figure 1: One word looks at all the others.', false, H, 0.36), ...body(0.34, 0.92, false),
  ),
  page(
    short(0.06, '3 Results', true, 0.016), ...body(0.09, 0.4, true), short(0.43, 'Table 1: How often each model was right.', true, H, 0.36),
    { y: 0.46, h: H, runs: [[0.1, 0.08, 'Model'], [0.3, 0.08, 'Right']] }, { y: 0.48, h: H, runs: [[0.1, 0.08, 'Before'], [0.3, 0.04, '71.2']] }, { y: 0.5, h: H, runs: [[0.1, 0.08, 'Ours'], [0.3, 0.04, '74.8']] },
    ...body(0.55, 0.92, true), ...body(0.06, 0.6, false), short(0.63, '4 Conclusion', false, 0.016), ...body(0.66, 0.92, false),
  ),
  page(short(0.06, 'References', true, 0.016), ...Array.from({ length: 12 }, (_, i) => row(0.09 + i * 0.03, `[${i + 1}] A. Tester. A study that does not exist, number ${i + 1}. 2020.`, true)), ...Array.from({ length: 12 }, (_, i) => row(0.09 + i * 0.03, `[${i + 13}] B. Tester. Another one that does not exist. 2021.`, false))),
]
export async function seedArticle(root: string, pages = ARTICLE, name = '1706.00000v7.pdf'): Promise<Book> {
  return new Books(fakeOffice().office, join(root, 'diagnostic-tutor', 'books'), readsAs({ pages, marks: [] })).add(Buffer.from(`%PDF-1.7 ${name}`), name)
}
