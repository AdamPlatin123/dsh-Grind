/** 测试用的一本小课本，和不碰真 DSH 工具的书架。14 张：封面、目录，正文从第 3 张开始印第 1 页。 */
import { join } from 'node:path'

import type { Office } from '../../src/host/book/office.js'
import type { ReadReply } from '../../src/host/book/read.js'
import { Books } from '../../src/host/book/shelf.js'
import type { Book, BookPage, PageLine } from '../../src/model/book/types.js'

/** 一行字，`h` 是字高，`x` 是从哪开始。 */
export const line = (y: number, text: string, h = 0.02, x = 0.1): PageLine => ({ y, h, runs: [[x, Math.min(0.85, Array.from(text).length * h * 1.4), text]] })
export const sheet = (...lines: PageLine[]): BookPage => ({ w: 500, h: 700, lines })
const TITLES = ['第一章 温度和热', '1.1 温度是什么', '1.2 热怎么跑', '第二章 冷却', '2.1 咖啡为什么先快后慢', '2.2 牛顿冷却定律', '第三章 渗透', '3.1 水往哪边走', '3.2 红细胞']
const PRINTED = [1, 1, 3, 5, 5, 7, 9, 9, 11]
const body = (no: number, ...lines: PageLine[]): BookPage => sheet(...lines, line(0.5, '这一段把上面的道理再换个说法讲一遍，方便对照着看。'), line(0.55, '看完想一想，再往下翻。'), line(0.95, String(no), 0.016, 0.5))
/** 每一节两张。第 7 张上有 2.1 的正文和一张图。 */
export const PAGES: BookPage[] = [
  sheet(line(0.4, '热学小课本', 0.06), line(0.5, '自己编的，用来试')),
  sheet(line(0.05, '目录', 0.04), ...TITLES.map((title, i): PageLine => ({ y: 0.15 + i * 0.05, h: 0.02, runs: [[0.1, 0.4, title], [0.85, 0.03, String(PRINTED[i])]] }))),
  body(1, line(0.06, TITLES[0]!, 0.05), line(0.15, TITLES[1]!, 0.03)), body(2), body(3, line(0.06, TITLES[2]!, 0.03)), body(4),
  body(5, line(0.06, TITLES[3]!, 0.05), line(0.15, TITLES[4]!, 0.03), line(0.2, '刚倒出来的咖啡和房间差得最多，所以凉得最快。'), line(0.23, '差得越少，凉得越慢，最后停在室温。'), line(0.42, '图 2-1 一杯咖啡的温度', 0.016, 0.35)), body(6),
  body(7, line(0.06, TITLES[5]!, 0.03)), body(8), body(9, line(0.06, TITLES[6]!, 0.05), line(0.15, TITLES[7]!, 0.03)), body(10), body(11, line(0.06, TITLES[8]!, 0.03)), body(12),
]
export const MARKS = PRINTED.map((no, i) => ({ title: TITLES[i]!, page: no + 2, level: TITLES[i]!.startsWith('第') ? 1 : 2 }))
/** 1×1 的 PNG。 */
export const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64')
export const PDF = Buffer.from('%PDF-1.7 这是一本小课本')

export interface Fake { readonly office: Office; readonly drawn: number[][]; readonly converted: string[]; ready: boolean }
export function fakeOffice(): Fake {
  const it: Fake = {
    ready: true, drawn: [], converted: [],
    office: {
      ready: () => it.ready,
      draws: () => true,
      toPdf: async (_, id, kind) => { it.converted.push(kind); return Buffer.from(`%PDF-${id}`) },
      draw: async (_, id, pages) => { it.drawn.push(id.split('-').slice(1).map(Number)); return new Map(pages.map((no) => [no, PNG])) },
    },
  }
  return it
}
export const readsAs = (reply: Partial<Extract<ReadReply, { pages: unknown }>> = {}) => async (): Promise<ReadReply> => ({ pages: PAGES, marks: MARKS, labels: null, ...reply })
/** 先把书放进这个 DSH 的数据目录，插件起来以后就找得到。 */
export const seed = (root: string, office = fakeOffice()): Promise<Book> => new Books(office.office, join(root, 'diagnostic-tutor', 'books'), readsAs()).add(PDF, '热学小课本.pdf')

/** 假课本的字节不是 PDF，画图的替身也只向宿主交出拆好的页。 */
export const cutForTest = async (_source: unknown, pages: readonly number[]) => ({
  pngs: new Map<number, Uint8Array>(), rough: new Map<number, Uint8Array>(), rest: pages, pdf: Buffer.from('selected pages'),
})
