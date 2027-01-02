/** 导师自己搭的图：格子、尺寸线、行名要对得齐；写对了的一样也不许动。 */
import { describe, expect, it } from 'vitest'

import { Kit, type Mark } from '../../src/model/lecture/chalk/kit-build.js'
import { place, type Sheet } from '../../src/model/lecture/chalk/kit-place.js'
import { engine } from '../../src/model/lecture/chalk/kit.js'
import type { Chalk, Part } from '../../src/model/lecture/chalk/types.js'

const scene = (parts: Part[], more: Partial<Chalk> = {}): Chalk => ({ type: 'chalk', id: 'k', domain: 'kit', parts, ...more })
const marksOf = (parts: Part[], more: Partial<Chalk> = {}): readonly Mark[] => new Kit(scene(parts, more), true, false).board().marks
const pick = <K extends Mark['k']>(marks: readonly Mark[], id: string, k: K): Extract<Mark, { k: K }> => marks.find((one) => one.id === id && one.k === k) as Extract<Mark, { k: K }>
const round = (n: number): number => Math.round(n * 1000) / 1000 || 0
/** 框的左、右、下、上四条边。 */
const box = (marks: readonly Mark[], id: string): number[] => { const { a, w = 0, h = 0 } = pick(marks, id, 'box'); return [a.x - w / 2, a.x + w / 2, a.y - h / 2, a.y + h / 2].map(round) }
/** 尺寸线的两头和它在哪一层。 */
const dim = (marks: readonly Mark[], id: string): number[] => { const { a, b } = pick(marks, id, 'dim'); return [a.x, a.y, b.x, b.y].map(round) }
const row = (id: string, n: number, y: number, more: Record<string, string | number | boolean> = {}): Part => ({ id, kind: 'box', each: `i=0..${n - 1}`, x: 'i*1.6', y, w: 1.6, h: 1.4, text: '', ...more })

describe('框按左下角写的，认得出来', () => {
  // 群友的截图：小华比爸爸矮 1/4，尺寸线和格子错开了半格，下面那条还压在格子上
  const father: Part[] = [
    row('kid', 3, 2.4, { tone: 'green' }), { id: 'less', kind: 'box', x: 4.8, y: 2.4, w: 1.6, h: 1.4, text: '矮 1/4', tone: 'ink' }, row('dad', 4, 0),
    { id: 'kidn', kind: 'text', x: -1.4, y: 3, text: '小华' }, { id: 'dadn', kind: 'text', x: -1.4, y: 0.6, text: '爸爸' },
    { id: 'd1', kind: 'dim', x: 0, y: 4.3, x2: 4.8, y2: 4.3, text: '135 厘米' }, { id: 'd2', kind: 'dim', x: 0, y: -0.6, x2: 6.4, y2: -0.6, text: '? 厘米' },
  ]
  it('线段图：三份、四份都从头量到尾，行名对着这一排的中间', () => {
    const marks = marksOf(father)
    expect([box(marks, 'kid.0')[0], box(marks, 'kid.2')[1]]).toEqual([dim(marks, 'd1')[0], dim(marks, 'd1')[2]])
    expect([box(marks, 'dad.0')[0], box(marks, 'dad.3')[1]]).toEqual([dim(marks, 'd2')[0], dim(marks, 'd2')[2]])
    expect(dim(marks, 'd2')[1]).toBeLessThan(box(marks, 'dad.0')[2]!)
    expect(pick(marks, 'kidn', 'label').a.y).toBeCloseTo(pick(marks, 'kid.0', 'box').a.y)
    expect(pick(marks, 'dadn', 'label').a.y).toBeCloseTo(pick(marks, 'dad.0', 'box').a.y)
    expect(engine.check(scene(father))).toEqual([])
  })
  it('只量了其中几份，也从第一份的边上量起', () => {
    const marks = marksOf([row('r', 5, 0), { id: 'd', kind: 'dim', x: 0, y: 1.9, x2: 4.8, y2: 1.9, text: '3 份' }])
    expect([box(marks, 'r.0')[0], box(marks, 'r.2')[1]]).toEqual([0, 4.8])
  })
  it('长短不一、按起点写的一排，一个接一个，不叠着', () => {
    const marks = marksOf([...[[0, 3], [3, 5], [8, 2]].map(([x, w], i): Part => ({ id: `p${i}`, kind: 'box', x: x!, y: 0, w: w!, h: 1, text: `P${i}` })), ...[0, 3, 8, 10].map((x): Part => ({ id: `t${x}`, kind: 'text', x, y: -0.4, text: String(x) }))])
    expect([0, 1, 2].map((i) => box(marks, `p${i}`).slice(0, 2))).toEqual([[0, 3], [3, 8], [8, 10]])
    // 刻度写在条子下面，不压在条子里
    expect(box(marks, 'p0')[2]).toBeGreaterThan(-0.4)
  })
  it('长方形标长宽、画对角线，四样对到一起', () => {
    const marks = marksOf([{ id: 'r', kind: 'box', x: 0, y: 0, w: 6, h: 4, text: '' }, { id: 'l', kind: 'dim', x: 0, y: -0.5, x2: 6, y2: -0.5, text: '6' }, { id: 'v', kind: 'dim', x: -0.5, y: 0, x2: -0.5, y2: 4, text: '4' }, { id: 'g', kind: 'line', x: 0, y: 0, x2: 6, y2: 4 }])
    expect(box(marks, 'r')).toEqual([0, 6, 0, 4])
  })
  it('柱子站在轴上；往上摞的、往下排的都接得上', () => {
    const bars = marksOf([{ id: 'ax', kind: 'axes', x: [0, 6], y: [0, 10] }, { id: 'b', kind: 'box', each: 'i=1..5', x: 'i', y: 0, w: 0.8, h: '2*i-1', text: '' }])
    expect(box(bars, 'b.3')).toEqual([2.6, 3.4, 0, 5])
    const up = marksOf([{ id: 'm', kind: 'box', each: 'i=0..3', x: 0, y: 'i', w: 4, h: 1, text: '块 {i}' }, { id: 't', kind: 'text', each: 'i=0..4', x: -0.2, y: 'i', text: '{i*4}K', side: 'left' }, { id: 'd', kind: 'dim', x: 4.4, y: 0, x2: 4.4, y2: 4, text: '16K' }])
    expect([box(up, 'm.0'), box(up, 'm.3')]).toEqual([[0, 4, 0, 1], [0, 4, 3, 4]])
    const down = marksOf([{ id: 'a', kind: 'box', x: 0, y: 0, w: 5, h: 1, text: '表头' }, { id: 'b', kind: 'box', x: 0, y: -1, w: 5, h: 2, text: '第一行' }, { id: 'd', kind: 'dim', x: 5.5, y: 0, x2: 5.5, y2: -3, text: '高 3' }])
    expect([box(down, 'a').slice(2), box(down, 'b').slice(2)]).toEqual([[-1, 0], [-3, -1]])
  })
  it('格子按左边起写：编号和连着它的箭头跟着走', () => {
    const marks = marksOf([{ id: 'a', kind: 'cells', x: 0, y: 0, values: [1, 1, 0, 0, 1], index: true }, { id: 'n', kind: 'dim', x: 0, y: -1.1, x2: 2, y2: -1.1, text: '网络号' }, { id: 'h', kind: 'dim', x: 2, y: -1.1, x2: 5, y2: -1.1, text: '主机号' }, { id: 'to', kind: 'arrow', x: 1, y: 2, to: 'a.2', text: '这一位' }])
    expect([box(marks, 'a.0')[0], box(marks, 'a.4')[1]]).toEqual([0, 5])
    expect([pick(marks, 'a#2', 'label').a.x, pick(marks, 'to', 'link').b.x]).toEqual([2.5, 2.5])
  })
})

describe('按正中间写对了的，一样也不动', () => {
  const same = (parts: Part[], ids: string[]): void => {
    const marks = marksOf(parts)
    for (const id of ids) { const mark = marks.find((one) => one.id === id)!, part = parts.find((one) => one.id === id)!; expect('a' in mark && [mark.a.x, mark.a.y], id).toEqual([part.x, part.y]) }
  }
  it('两辆车中心到中心的距离、滑块走了多远', () => {
    same([{ id: 'a', kind: 'box', x: 0, y: 0, w: 1.6, h: 0.8, text: '甲' }, { id: 'b', kind: 'box', x: 6, y: 0, w: 1.6, h: 0.8, text: '乙' }, { id: 'd', kind: 'dim', x: 0, y: -0.9, x2: 6, y2: -0.9, text: '30 m' }, { id: 'v', kind: 'arrow', x: 0, y: 0.9, x2: 1.6, y2: 0.9, text: 'v' }], ['a', 'b', 'd', 'v'])
  })
  it('一条梁，力作用在中间某处，两头是支座', () => {
    same([{ id: 'beam', kind: 'box', x: 4, y: 0, w: 8, h: 0.4, text: '' }, { id: 'P', kind: 'arrow', x: 3, y: 1.6, x2: 3, y2: 0.25 }, { id: 'l', kind: 'dim', x: 0, y: -0.9, x2: 3, y2: -0.9, text: '3 m' }, { id: 'r', kind: 'dim', x: 3, y: -0.9, x2: 8, y2: -0.9, text: '5 m' }, { id: 'A', kind: 'dot', x: 0, y: -0.2, text: 'A' }, { id: 'B', kind: 'dot', x: 8, y: -0.2, text: 'B' }], ['beam', 'l', 'r', 'A'])
  })
  it('数组的下标和指针：指到最后一格外面、两个下标差几格', () => {
    const marks = marksOf([{ id: 'a', kind: 'cells', x: 0, y: 0, values: [3, 8, 2, 9, 5], index: true }, { id: 'hi', kind: 'text', x: 5, y: 0, text: 'hi = 5' }, { id: 'd', kind: 'dim', x: 1, y: -1.3, x2: 4, y2: -1.3, text: '差 3 格' }])
    expect([box(marks, 'a.0')[0], dim(marks, 'd')]).toEqual([-0.5, [1, -1.3, 4, -1.3]])
  })
  it('一条数轴上摆着一个框，连着箭头的几个框', () => {
    same([{ id: 'b', kind: 'box', x: 5, y: 1, w: 2, h: 0.6, text: '区间' }, ...Array.from({ length: 11 }, (_, i): Part => ({ id: `t${i}`, kind: 'text', x: i, y: -0.5, text: String(i) }))], ['b', 't3'])
    same([{ id: 'a', kind: 'box', x: 0, y: 0, w: 2, h: 1, text: '输入' }, { id: 'b', kind: 'box', x: 4, y: 0, w: 2, h: 1.6, text: '处理' }, { id: 'l', kind: 'arrow', from: 'a', to: 'b' }], ['a', 'b'])
  })
  it('素材库里的半成品不归这里管', () => {
    const plain = marksOf([{ id: 'm', kind: 'use', of: 'parabola', a: 1, b: 2, c: -8 }]), more = marksOf([{ id: 'm', kind: 'use', of: 'parabola', a: 1, b: 2, c: -8 }, { id: 'b', kind: 'box', x: 0, y: 3, w: 1, h: 1, text: '甲' }])
    expect(more.filter(({ id }) => id.startsWith('m/'))).toEqual(plain)
  })
})

describe('尺寸线', () => {
  it('写从谁量到谁，两头贴着最外面的边，线在外面', () => {
    const parts: Part[] = [row('r', 4, 0), { id: 'd', kind: 'dim', from: 'r', to: 'r', side: 'below', text: '全长' }, { id: 'e', kind: 'dim', from: 'r.0', to: 'r.2', side: 'above', text: '三份' }, { id: 'h', kind: 'dim', from: 'r.3', to: 'r.3', side: 'right', text: '高' }]
    const marks = marksOf(parts), [d, e, h] = [dim(marks, 'd'), dim(marks, 'e'), dim(marks, 'h')]
    expect([d[0], d[2], e[0], e[2], h[1], h[3]]).toEqual([-0.8, 5.6, -0.8, 4, -0.7, 0.7])
    expect([d[1]! < -0.7, e[1]! > 0.7, h[0]! > 5.6]).toEqual([true, true, true])
    expect(engine.check(scene([row('r', 4, 0), { id: 'd', kind: 'dim', from: 'r', to: 'nobody' }])).join()).toContain('nobody')
  })
  it('两点之间的，平行着放在图形外面', () => {
    const marks = marksOf([{ id: 'A', kind: 'dot', x: 0, y: 0 }, { id: 'B', kind: 'dot', x: 4, y: 0 }, { id: 'C', kind: 'dot', x: 4, y: 3 }, { id: 't', kind: 'poly', points: ['0,0', '4,0', '4,3'] }, { id: 'd', kind: 'dim', from: 'A', to: 'C', text: '5' }, { id: 'e', kind: 'dim', from: 'A', to: 'B', text: '4' }])
    const [x, y, x2, y2] = dim(marks, 'd') as [number, number, number, number]
    expect(Math.hypot(x2 - x, y2 - y)).toBeCloseTo(5)
    expect([x < 0, y > 0, dim(marks, 'e')[1]! < 0]).toEqual([true, true, true])
  })
  it('从一排框中间穿过去的挪到外面，差一点没贴上的贴上去', () => {
    const marks = marksOf([{ id: 'b', kind: 'box', each: 'i=0..2', x: 'i*3.33+1.67', y: 0, w: 3.33, h: 1, text: '1/3' }, { id: 'd', kind: 'dim', x: 0, y: -0.2, x2: 10.1, y2: -0.2, text: '10 米' }])
    expect(dim(marks, 'd')[1]).toBeLessThan(-0.5)
    expect([dim(marks, 'd')[0], dim(marks, 'd')[2]]).toEqual([box(marks, 'b.0')[0], box(marks, 'b.2')[1]])
    // 一个空框里头量宽度，是故意的
    expect(dim(marksOf([{ id: 'r', kind: 'box', x: 0, y: 0, w: 6, h: 4, text: '' }, { id: 'd', kind: 'dim', x: -3, y: 0.5, x2: 3, y2: 0.5, text: '6' }]), 'd')[1]).toBe(0.5)
  })
  it('学生拖条件，份数变了也一直对得上', () => {
    for (const n of [2, 3, 5, 8]) {
      const marks = marksOf([{ id: 'r', kind: 'box', each: 'i=0..n-1', x: 'i*6/n', y: 0, w: '6/n', h: 1, text: '1/{n}' }, { id: 'd', kind: 'dim', x: 0, y: -0.5, x2: 6, y2: -0.5, text: '1' }, { id: 'e', kind: 'dim', x: 0, y: 1.5, x2: '6/n*(n-1)', y2: 1.5, text: '{n-1}/{n}' }], { vars: [{ name: 'n', value: n, min: 2, max: 8, step: 1 }] })
      expect([box(marks, 'r.0')[0], box(marks, `r.${n - 1}`)[1], box(marks, `r.${n - 2}`)[1]], String(n)).toEqual([0, 6, dim(marks, 'e')[2]])
    }
  })
})

describe('画到纸上，宽屏和手机都不压', () => {
  const sheets = (parts: Part[], w: number): readonly Sheet[] => place(new Kit(scene(parts), true, false).board(), w).items
  const word = (items: readonly Sheet[], id: string): Extract<Sheet, { k: 'text' }> => items.find((one) => one.id === id && one.k === 'text') as Extract<Sheet, { k: 'text' }>
  const rect = (items: readonly Sheet[], id: string): Extract<Sheet, { k: 'rect' }> => items.find((one) => one.id === id && one.k === 'rect') as Extract<Sheet, { k: 'rect' }>
  it.each([350, 640])('宽 %i：长和宽的数都写在长方形外面', (w) => {
    const items = sheets([{ id: 'r', kind: 'box', x: 0, y: 0, w: 6, h: 4, text: '' }, { id: 'l', kind: 'dim', x: 0, y: -0.5, x2: 6, y2: -0.5, text: '6 cm' }, { id: 'v', kind: 'dim', x: -0.5, y: 0, x2: -0.5, y2: 4, text: '4 cm' }], w), r = rect(items, 'r'), l = word(items, 'l'), v = word(items, 'v')
    expect(v.x + 20).toBeLessThan(r.x)
    expect(v.x - 20).toBeGreaterThan(0)
    expect(l.y - 10).toBeGreaterThan(r.y + r.h)
  })
  it.each([350, 640])('宽 %i：尺寸线不从格子编号上穿过去', (w) => {
    const items = sheets([{ id: 'a', kind: 'cells', x: 0, y: 0, values: [1, 1, 0, 0, 1, 0, 1, 0], index: true }, { id: 'n', kind: 'dim', x: 0, y: -1.1, x2: 3, y2: -1.1, text: '网络号 3 位' }, { id: 'h', kind: 'dim', x: 3, y: -1.1, x2: 8, y2: -1.1, text: '主机号 5 位' }], w)
    const level = (id: string): number => Number(/^M[\d.]+ ([\d.]+)/.exec((items.find((one) => one.id === id && one.k === 'line') as Extract<Sheet, { k: 'line' }>).d)![1])
    expect(level('n')).toBeCloseTo(level('h'))
    expect(level('n')).toBeGreaterThan(word(items, 'a#0').y + 2)
    expect(word(items, 'n').y - 10).toBeGreaterThan(level('n'))
  })
})

it('两个写着字的框搭住一半，要导师重摆；套在里面的、挨着的不管', () => {
  const two = (x: number, w: number): string => engine.check(scene([{ id: 'a', kind: 'box', x: 0, y: 0, w: 4, h: 2, text: '甲' }, { id: 'b', kind: 'box', x, y: 0.2, w, h: 1, text: '乙' }])).join()
  expect(two(2, 3)).toContain('middle of a box')
  expect([two(3.5, 3), two(6, 2)]).toEqual(['', ''])
})

/** 同一张图，按正中间写一遍、按左下角写一遍，画出来得一样。 */
describe('两种写法画出同一张图', () => {
  let seed = 20270102
  const next = (from: number, to: number): number => { seed = (seed * 1103515245 + 12345) % 2147483648; return from + Math.floor(seed / 2147483648 * (to - from + 1)) }
  const both = (make: (put: (x: number, y: number, w: number, h: number) => { x: number; y: number; w: number; h: number }) => Part[]): void => {
    const [mid, low] = [make((x, y, w, h) => ({ x: x + w / 2, y: y + h / 2, w, h })), make((x, y, w, h) => ({ x, y, w, h }))].map((parts) => marksOf(parts))
    const shape = (marks: readonly Mark[]) => marks.map((mark) => (mark.k === 'box' ? box(marks, mark.id) : mark.k === 'dim' ? dim(marks, mark.id) : 'a' in mark ? [round(mark.a.x), round(mark.a.y)] : []))
    expect(shape(low!), JSON.stringify(low)).toEqual(shape(mid!))
  }
  it('几排份数不同的线段图，一百五十张', () => {
    for (let k = 0; k < 150; k += 1) {
      const w = next(2, 30) / 10, h = next(5, 15) / 10, rows = next(1, 3), counts = Array.from({ length: rows }, () => next(2, 8)), gap = h + next(8, 20) / 10
      both((put) => counts.flatMap((n, j): Part[] => [
        ...Array.from({ length: n }, (_, i): Part => ({ id: `r${j}.${i}`, kind: 'box', text: '', ...put(round(i * w), round(j * gap), w, h) })),
        { id: `n${j}`, kind: 'text', x: -1.5, y: round(j * gap + h / 2), text: '甲' },
        { id: `d${j}`, kind: 'dim', x: 0, y: round(j * gap - 0.4), x2: round(n * w), y2: round(j * gap - 0.4), text: '?' },
      ]))
    }
  })
  it('长短不一、一段接一段的，一百五十张', () => {
    for (let k = 0; k < 150; k += 1) {
      const sizes = [next(1, 9), ...Array.from({ length: next(1, 5) }, () => next(1, 9))], h = next(5, 15) / 10, at = sizes.map((_, i) => sizes.slice(0, i).reduce((a, b) => a + b, 0)), all = sizes.reduce((a, b) => a + b, 0)
      both((put) => [...sizes.map((w, i): Part => ({ id: `p${i}`, kind: 'box', text: `P${i}`, ...put(at[i]!, 0, w, h) })), ...[...at, all].map((x): Part => ({ id: `t${x}`, kind: 'text', x, y: -0.35, text: String(x) }))])
    }
  })
  it('标了长宽的长方形，一百张', () => {
    for (let k = 0; k < 100; k += 1) {
      const [w, h, x, y] = [next(2, 20), next(2, 20), next(-5, 5), next(-5, 5)]
      both((put) => [{ id: 'r', kind: 'box', text: '', ...put(x, y, w, h) }, { id: 'l', kind: 'dim', x, y: y - 1, x2: x + w, y2: y - 1, text: '长' }, { id: 'v', kind: 'dim', x: x + w + 1, y, x2: x + w + 1, y2: y + h, text: '宽' }])
    }
  })
})
