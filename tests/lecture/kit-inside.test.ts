/** 图上的东西一样都不许跑到图外面，字也不许压在轴名上。 */
import { describe, expect, it } from 'vitest'

import { Kit } from '../../src/model/lecture/chalk/kit-build.js'
import { place, type Box, type Paper } from '../../src/model/lecture/chalk/kit-place.js'
import { materials } from '../../src/model/lecture/chalk/kit-shelf.js'
import { bowed } from '../../src/model/lecture/chalk/kit-stay.js'
import { outside } from '../../src/model/lecture/chalk/kit.js'
import { inspect } from '../../src/model/lecture/chalk/state.js'
import type { Chalk, Part } from '../../src/model/lecture/chalk/types.js'

const NONE = { l: 0, r: 0, t: 0, b: 0 }
const scene = (parts: Part[]): Chalk => ({ type: 'chalk', id: 'k', domain: 'kit', parts })
const papers = (one: Chalk): Paper[] => [350, 640].map((w) => place(new Kit(one, true, false).board(), w))
/** 一样东西的线经过哪些点。 */
const trail = (paper: Paper, id: string): { x: number; y: number }[] => paper.items.flatMap((item) => (item.id === id && item.k === 'line' ? [...item.d.matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)].map(([, x, y]) => ({ x: Number(x), y: Number(y) })) : []))
const holds = ({ x, y, w, h }: Box, pts: readonly { x: number; y: number }[], slack = 3): boolean => pts.every((p) => p.x >= x - slack && p.x <= x + w + slack && p.y >= y - slack && p.y <= y + h + slack)

/** 用户截图里的那张 p-V 图：b 弯回 a 的虚线冲出坐标框几百像素，名字压在「体积 V」上。 */
const cycle = (bend: number): Chalk => scene([
  { id: 'ax', kind: 'axes', x: [0, 4], y: [0, 4], xLabel: '体积 V', yLabel: '压强 p' },
  { id: 'a', kind: 'dot', x: 0.8, y: 0.8, text: 'a', side: 'below' }, { id: 'b', kind: 'dot', x: 3, y: 3, text: 'b', side: 'above' },
  { id: 'c', kind: 'dot', x: 0.8, y: 3, text: 'c', side: 'above' }, { id: 'd', kind: 'dot', x: 3, y: 0.8, text: 'd', side: 'right' },
  { id: 'ac', kind: 'arrow', from: 'a', to: 'c' }, { id: 'cb', kind: 'arrow', from: 'c', to: 'b' }, { id: 'ad', kind: 'arrow', from: 'a', to: 'd', tone: 'hot' }, { id: 'db', kind: 'arrow', from: 'd', to: 'b', tone: 'hot' },
  { id: 'ba', kind: 'arrow', from: 'b', to: 'a', dash: true, tone: 'green', text: '返回 ba', bend },
])

describe('弯线', () => {
  it.each([0.2, -0.5, 1, 1.5, -5, 20, 30, -30, 90, 180, 5000])('弯度写成 %s，也还在坐标框里，名字不压轴名', (bend) => {
    for (const paper of papers(cycle(bend))) {
      const pts = trail(paper, 'ba')
      expect(pts.length).toBeGreaterThan(2)
      expect(holds(paper.panels[0]!, pts)).toBe(true)
      expect(paper.over).toEqual(NONE)
      expect(paper.clashes).toEqual([])
      const name = paper.items.find((item) => item.k === 'text' && item.text === '返回 ba')!, axis = paper.rules.find((item) => item.k === 'text' && item.text === '体积 V')!
      if (!('x' in name) || !('x' in axis)) throw new Error('字没写出来')
      expect(Math.abs(name.y - axis.y) > 12 || Math.abs(name.x - axis.x) > 50).toBe(true)
    }
  })

  it('按角度写的换成该有的弯度，本来写对的一点不动', () => {
    expect([0, 0.2, -0.5, 1].map(bowed)).toEqual([0, 0.2, -0.5, 1])
    expect(bowed(30)).toBeCloseTo(0.289, 3)
    expect(bowed(-45)).toBeCloseTo(-0.5, 3)
    expect(bowed(3)).toBe(0.18)
    expect(bowed(180)).toBeLessThan(0.6)
  })

  it('没写坐标范围的白纸、竖着的时间线上也一样', () => {
    for (const bend of [0.8, 2, 30, -60]) {
      for (const parts of [
        [{ id: 'p', kind: 'dot', x: 2, y: 2 }, { id: 'q', kind: 'dot', x: 8, y: 4 }, { id: 'l', kind: 'arrow', from: 'p', to: 'q', bend, text: '路线' }],
        [{ id: 't', kind: 'lanes', names: ['客户端', '服务器'], end: 10 }, { id: 'l', kind: 'arrow', x: 0, y: 1, x2: 1, y2: 2, bend, text: 'SYN' }],
      ]) for (const paper of papers(scene(parts))) { expect(holds({ x: 0, y: 0, w: paper.w, h: paper.h }, trail(paper, 'l'))).toBe(true); expect(paper.over).toEqual(NONE) }
    }
  })
})

describe('写到范围外面的', () => {
  const sheet: Part = { id: 's', kind: 'space', x: [0, 10], y: [0, 6] }, dot = (x: number): Part => ({ id: 'r', kind: 'dot', x, y: 3, text: 'R' })
  it('差得不远就把纸铺大，全画出来', () => {
    for (const part of [dot(14), { id: 'r', kind: 'box', x: 12, y: -2, w: 3, h: 2, text: '盒子' }, { id: 'r', kind: 'circle', x: 5, y: 3, r: 8 }, { id: 'r', kind: 'curve', x: '5+9*cos(t)', y: '3+9*sin(t)', t: [0, 6.28] }] as Part[]) {
      for (const paper of papers(scene([sheet, part]))) { expect(paper.items.length).toBeGreaterThan(0); expect(paper.over).toEqual(NONE) }
      expect(outside(scene([sheet, part]))).toEqual([])
    }
  })
  it('远得离谱的，交图时说清楚；已经讲过的课照画，不能整张换成一句报错', () => {
    const far = scene([sheet, { id: 'p', kind: 'dot', x: 2, y: 2, text: 'P' }, dot(60)])
    expect(outside(far)[0]).toContain('x = 60')
    expect(inspect(far).ok).toBe(true)
    for (const paper of papers(far)) { expect(paper.over).toEqual(NONE); expect(paper.items.some((item) => item.id === 'p')).toBe(true) }
  })
  it('力从图边上伸出去，就给它留出地方', () => {
    const one = scene([{ id: 'ax', kind: 'axes', x: [0, 10], y: [0, 6], xLabel: 't', yLabel: 'v' }, { id: 'f', kind: 'force', x: 9.8, y: 5.8, size: 5, angle: 45, text: '力' }, { id: 'g', kind: 'force', x: 0.2, y: 0.2, size: 5, angle: -135, text: '反力' }])
    for (const paper of papers(one)) expect(paper.over).toEqual(NONE)
  })
})

it.each(materials().map(({ name }) => name))('素材 %s 每一步都在图里', (name) => {
  for (let at = 0, end = 0; at <= end; at += 1) {
    const board = new Kit({ ...scene([{ id: 'm', kind: 'use', of: name }]), example: true, at }, true, false).board()
    end = board.end
    for (const w of [350, 640]) {
      const paper = place(board, w)
      expect(paper.over).toEqual(NONE)
      // 轴名写得下，不掉到图外
      for (const rule of paper.rules) if (rule.k === 'text') expect(rule.y).toBeLessThanOrEqual(paper.h)
    }
  }
})
