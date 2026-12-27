/** 摆在学习者面前的图和数据：挑哪几张图，从板书里剪哪几个数。 */
import { describe, expect, it } from 'vitest'

import { deskOf } from '../../src/client/lecture/desk.js'
import { foldBoard } from '../../src/client/lecture/fold.js'
import type { Beat } from '../../src/client/lecture/order.js'
import { plainMath } from '../../src/model/lecture/ink.js'
import type { Action, Segment } from '../../src/model/lecture/types.js'

const board = (...actions: Action[]) => {
  const segment: Segment = { v: 1, id: 's1', sessionId: 'a', seq: 1, kind: 'lesson', title: '热茶', createdAt: '', steps: actions.map((action) => ({ say: '。', do: action })) }
  return foldBoard(segment.steps.map((step, i): Beat => ({ segment, step, index: i, key: `s1:${i}` }) as unknown as Beat))
}
const note = (id: string, text: string, style?: 'key' | 'example' | 'careful'): Action => ({ type: 'write', id, text, ...(style ? { style } : {}) })
const plot = (id: string): Action => ({ type: 'plot', id, fn: 'x', xMin: 0, xMax: 4 })
const facts = (...actions: Action[]): string[] => (deskOf(board(...actions, plot('p')))?.facts ?? []).map(({ units }) => units.map((unit) => (unit.kind === 'char' ? unit.ch : plainMath(unit.tex))).join(''))

describe('数据', () => {
  it('一句一句剪开，只留有数的那几截', () => {
    expect(facts(note('a', '桌上一杯茶，刚倒出来 **90 度**；屋里 20 度。放着不管'))).toEqual(['刚倒出来 90 度', '屋里 20 度'])
    expect(facts(note('a', '- 光速 $3\\times10^8$ 米每秒\n- 地球到太阳 1.5 亿公里\n- 人口 1,400,000,000'))).toEqual([`光速 ${plainMath('3\\times10^8')} 米每秒`, '地球到太阳 1.5 亿公里', '人口 1,400,000,000'])
  })
  it('「所以……」是结论，留给学习者自己讲', () => { expect(facts(note('a', '茶 90 度，所以差 70 度'))).toEqual(['茶 90 度']) })
  it('总结、标题、编号、太长的、重复的都不要', () => {
    expect(facts(note('k', '茶停在 20 度', 'key'), note('a', '# 第 2 课 3 件事\n第 3 步看图\n1 + 1 = 2\n茶 90 度\n茶 90度\n把这一杯刚刚倒出来的特别特别烫的茶放在桌上等 40 分钟'))).toEqual(['茶 90 度'])
  })
  it('照着剪下来的位置，还能在原来的便签上找到', () => {
    const [fact] = deskOf(board(note('a', '一杯茶，90 度的水'), plot('p')))!.facts
    expect(fact).toMatchObject({ beat: 0, from: 4, to: 9 })
  })
})

describe('图', () => {
  it('最多四张：导师讲得最细的先留，照原来的先后摆；划掉的不要', () => {
    const many = board(plot('a'), plot('b'), plot('c'), plot('d'), plot('e'), { type: 'point', target: 'e', x: 1 }, plot('bad'), { type: 'cross', target: 'bad' })
    expect(deskOf(many)!.pictures.map(({ beat }) => beat)).toEqual([0, 1, 2, 4])
    expect(deskOf(many, (at) => at === 's1:3')!.pictures.map(({ beat }) => beat)).toEqual([0, 1, 3, 4])
  })
  it('没有图、数据也不到两个：不摆，照旧用整块白板', () => {
    expect(deskOf(board(note('a', '热往冷的地方跑，茶 90 度')))).toBeNull()
    expect(deskOf(board(note('a', '茶 90 度，屋里 20 度')))!.pictures).toEqual([])
  })
})
