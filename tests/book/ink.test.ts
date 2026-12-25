/** 字印在哪由程序自己量：读图、量墨、把模型抄的字对上去。真的扫描件和照片在 `tools/e2e/scan-walk.mjs` 里。 */
import { describe, expect, it } from 'vitest'

import { jpegSize, photosToPdf } from '../../src/host/book/photo-pdf.js'
import { grayOf, turnedPng } from '../../src/host/book/png.js'
import { alignLines } from '../../src/model/book/align.js'
import { charsOf, findOnPage } from '../../src/model/book/find.js'
import { inkRows } from '../../src/model/book/ink.js'
import { splitExam } from '../../src/model/book/split.js'
import { lineText } from '../../src/model/book/types.js'
import type { BookPage } from '../../src/model/book/types.js'
import { drawn, PAPER, pngOf, rowsOf } from './picture.js'
import type { Row } from './picture.js'
import { P2022 } from './papers.js'

const inkOf = (rows: readonly Row[], paper?: number) => inkRows({ ...PAPER, light: drawn(rows, PAPER, paper) })
const row = (y: number, text: string, x = 80, size = 24): Row => ({ x, y, size, text })
/** 一行抄来的字，印在多高。 */
const at = (lines: ReturnType<typeof alignLines>['lines'], text: string): number => Math.round((lines.find((line) => lineText(line).includes(text))?.y ?? -1) * PAPER.h)

describe('读图', () => {
  it('灰的、彩的、带透明的都读得出来；坏的、不是 PNG 的说读不出来', () => {
    const light = drawn([row(100, '热学')])
    for (const step of [1, 3, 4] as const) expect(Buffer.from(grayOf(pngOf(light, PAPER, step))!.light).equals(Buffer.from(light))).toBe(true)
    expect(grayOf(Buffer.from('hello'))).toBeUndefined()
    expect(grayOf(pngOf(light).subarray(0, 900))).toBeUndefined()
  })

  it('横着的、倒着的转正，转回来和原来一样', () => {
    const png = pngOf(drawn([row(100, '热学'), row(300, '变凉', 400)]))
    const side = turnedPng(png, 90)!
    expect(grayOf(side)).toMatchObject({ w: PAPER.h, h: PAPER.w })
    const back = grayOf(turnedPng(side, 270)!)!
    expect(Buffer.from(back.light).equals(Buffer.from(grayOf(png)!.light))).toBe(true)
    const over = grayOf(turnedPng(turnedPng(png, 180)!, 180)!)!
    expect(Buffer.from(over.light).equals(Buffer.from(grayOf(png)!.light))).toBe(true)
  })

  it('几张 JPEG 拼成 PDF：一张一页，高照比例；不是 JPEG 的不收', () => {
    const jpeg = Buffer.concat([Buffer.from('ffd8ffe00004abcdffc0000b08', 'hex'), Buffer.from([4, 0, 3, 0]), Buffer.from('03011100ffd9', 'hex')])
    expect(jpegSize(jpeg)).toEqual({ w: 768, h: 1024, gray: false })
    expect(jpegSize(Buffer.from('89504e47', 'hex'))).toBeUndefined()
    const pdf = photosToPdf([jpeg, jpeg]).toString('latin1')
    expect(pdf.match(/\/Type \/Page /g)).toHaveLength(2)
    expect(pdf).toContain('/MediaBox [0 0 595 793]')
    const start = Number(/startxref\n(\d+)/.exec(pdf)![1])
    expect(pdf.slice(start, start + 4)).toBe('xref')
    expect(() => photosToPdf([Buffer.from('x')])).toThrow()
  })
})

describe('把抄来的字对到图上', () => {
  const page = [row(60, '热学小测'), row(140, '1．急着喝咖啡，牛奶现在加还是等一等再加？'), row(200, 'A．现在加'), row(200, 'B．等一等', 420), row(260, '2．冬天摸铁栏杆比摸木头凉，这是为什么？'), row(320, '写在下面。')]

  it('一行对一行；并排的两个选项各在各的地方', () => {
    const { lines, sure } = alignLines(['热学小测', '1．急着喝咖啡，牛奶现在加还是等一等再加？', 'A．现在加  B．等一等', '2．冬天摸铁栏杆比摸木头凉，这是为什么？', '写在下面。'], inkOf(page))
    expect(sure).toBe(true)
    for (const [text, y] of [['热学小测', 60], ['急着喝', 140], ['A．', 200], ['铁栏杆', 260], ['写在', 320]] as const) expect(Math.abs(at(lines, text) - y)).toBeLessThan(8)
    const [spot] = findOnPage({ lines }, 'B．等一等')!
    expect(Math.abs(spot!.x * PAPER.w - 420)).toBeLessThan(14)
    expect(Math.abs(spot!.y * PAPER.h - 200)).toBeLessThan(8)
  })

  it('模型把两行并成一段、漏掉一行、认错几个字：别的行还是对的', () => {
    const ink = inkOf([...page, row(380, '还有一行，模型漏掉了没有抄。'), row(440, '最后一行在这里收尾，不能错。')])
    const { lines, sure } = alignLines(['热学小测', '1．急着喝咖啡，牛奶现在加还是等一等再加？', 'A．现在加 B．等一等', '2．冬天摸铁拦杆比摸木头凉，这是为什么？ 写在下面。', '最后一行在这里收尾，不能错。'], ink)
    expect(sure).toBe(true)
    expect(Math.abs(at(lines, '铁拦杆') - 260)).toBeLessThan(8)
    expect(Math.abs(at(lines, '写在') - 320)).toBeLessThan(8)
    expect(Math.abs(at(lines, '收尾') - 440)).toBeLessThan(8)
  })

  it('灰纸上也量得出来；印得一样的字，每个字在哪差不了半个字', () => {
    const { lines } = alignLines(page.slice(4).map(({ text }) => text), inkOf(page.slice(4), 205))
    const chars = charsOf(lines[0]!, 0)
    const found = chars.find(({ ch }) => ch === '铁')!
    expect(Math.abs(found.x * PAPER.w - (80 + (0.52 + 1 + 3) * 24))).toBeLessThan(12)
  })

  it('抄的和图对不上：老实说不知道在哪，先后不乱；一行也没有就是空的', () => {
    const { lines, sure } = alignLines(['这一页抄的完全是另外一回事，又长又多，和图上印的对不上。', '第二句也一样，说的是别处的内容，图上根本没有这么多字可以放。', '第三句。'], inkOf([row(100, '短'), row(500, '另')]))
    expect(sure).toBe(false)
    expect(lines.every(({ loose }) => loose)).toBe(true)
    expect(lines.map(lineText).at(-1)).toBe('第三句。')
    expect(findOnPage({ lines }, '第二句')).toEqual([])
    expect(findOnPage({ lines }, '没有的话')).toBeNull()
    expect(alignLines([], [])).toEqual({ lines: [], sure: true })
  })

  it('照图量出来的位置剪得了题；对不上位置的那一页，整页摆出来', () => {
    const read = (own: BookPage): BookPage => ({ ...own, lines: alignLines(own.lines.map(lineText), inkOf(rowsOf(own))).lines })
    const want = splitExam(P2022, '期末.pdf').papers[0]!.questions
    const got = splitExam(P2022.map(read), '期末.pdf').papers[0]!.questions
    expect(got.map(({ no }) => no)).toEqual(want.map(({ no }) => no))
    got.forEach(({ cuts }, i) => expect(Math.abs(cuts[0]!.y - want[i]!.cuts[0]!.y)).toBeLessThan(0.01))
    const lost = splitExam([read(P2022[0]!), { ...P2022[1]!, lines: alignLines(P2022[1]!.lines.map(lineText), []).lines }], '期末.pdf').papers[0]!.questions
    expect(lost.map(({ no }) => no)).toEqual(['1', '2', '3', '4', '5'])
    expect(lost.slice(3).map(({ cuts }) => cuts)).toEqual([[{ page: 2, x: 0, y: 0, w: 1, h: 1 }], [{ page: 2, x: 0, y: 0, w: 1, h: 1 }]])
  })

  it('选项折到下一行的一个字，模型抄在原来那一行里：那一点墨空着，不会把下一题的题号挤过去', () => {
    const print = [row(60, '5．变凉的快慢和什么成正比？'), row(100, 'A．水多少', 100), row(100, 'B．杯子颜色', 280), row(100, 'C．和周围差多少', 480), row(140, '度', 520), row(200, '6．太阳晒得脸发热，这时热是靠什么传过来的？')]
    const { lines } = alignLines(['5．变凉的快慢和什么成正比？', 'A．水多少  B．杯子颜色  C．和周围差多少度', '6．太阳晒得脸发热，这时热是靠什么传过来的？'], inkOf(print))
    expect(lines.map(lineText)).toContain('6．太阳晒得脸发热，这时热是靠什么传过来的？')
    expect(Math.abs(at(lines, '6．太阳') - 200)).toBeLessThan(8)
  })

  it('选项全是数字，比汉字矮一截，又一行一个地抄来：还是并排放在那一行上，不会跑去填题目那一行', () => {
    const print = [row(60, '1．一碗汤放在房间里慢慢变凉，再过十分钟它大约是多少'), ...['A．20', 'B．30', 'C．35', 'D．40'].map((text, i) => row(100, text, 100 + i * 170, 20)), row(160, '2．暖气片一般装在窗户下面，主要是为了利用什么')]
    const { lines, sure } = alignLines(['1．一碗汤放在房间里慢慢变凉，再过十分钟它大约是多少', 'A．20', 'B．30', 'C．35', 'D．40', '2．暖气片一般装在窗户下面，主要是为了利用什么'], inkOf(print))
    expect(sure).toBe(true)
    for (const [i, text] of ['A．20', 'B．30', 'C．35', 'D．40'].entries()) {
      const [spot] = findOnPage({ lines }, text)!
      expect(Math.abs(spot!.x * PAPER.w - (100 + i * 170))).toBeLessThan(14)
      expect(Math.abs(at(lines, text) - 100)).toBeLessThan(10)
    }
  })
})
