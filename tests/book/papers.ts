/** 测试用的两张小卷子，自己编的：2022 年的分两个大题、题号一直往下编，2023 年的只有一个大题。 */
import { join } from 'node:path'

import { Books } from '../../src/host/book/shelf.js'
import type { Book, BookPage } from '../../src/model/book/types.js'
import { fakeOffice, line, readsAs, sheet } from './shelf.js'

const rows = (list: readonly string[]): BookPage => sheet(...list.map((text, i) => line(0.05 + i * 0.05, text, i === 0 ? 0.03 : 0.02)))
export const P2022: BookPage[] = [
  rows(['2022 年《热学》期末考试试卷', '考试时间：120 分钟　满分：100 分', '一、选择题（每小题 5 分，共 15 分）', '1．一杯咖啡放在房间里，凉得最快的时候是', 'A．刚倒出来时　B．快到室温时', '2．铁勺放进热汤里，勺柄变烫主要靠', 'A．传导　B．辐射', '3．红细胞放进浓盐水里，它会', 'A．胀大　B．皱起来']),
  rows(['二、简答题（共 20 分）', '4．（12 分）为什么曲线前面陡、后面平？说说它最后停在哪里。', '写在下面。', '5．（8 分）保温杯的银色内壁挡住了哪一种传热？']),
]
export const P2023: BookPage[] = [
  rows(['2023 年《热学》期末考试试卷', '一、简答题（每小题 10 分，共 30 分）', '1．急着喝咖啡，牛奶现在加还是等五分钟再加？', '2．冬天摸铁栏杆比摸木头凉，这是为什么？', '3．腌黄瓜时加盐，黄瓜为什么会出水？']),
]
/** 照顺序：咖啡、铁勺、红细胞、曲线、保温杯 ／ 牛奶、铁栏杆、腌黄瓜。 */
export const TOPICS = [{ name: '变凉有多快', questions: ['a1', 'a4', 'b1'] }, { name: '热怎么跑', questions: ['a2', 'a5', 'b2'] }, { name: '水往哪边走', questions: ['a3', 'b3'] }]
export async function seedPapers(root: string): Promise<Book[]> {
  const put = (pages: BookPage[], name: string): Promise<Book> => new Books(fakeOffice().office, join(root, 'diagnostic-tutor', 'books'), readsAs({ pages, marks: [] })).add(Buffer.from(`%PDF-1.7 ${name}`), name)
  return [await put(P2022, '热学 2022 期末.pdf'), await put(P2023, '热学 2023 期末.pdf')]
}
