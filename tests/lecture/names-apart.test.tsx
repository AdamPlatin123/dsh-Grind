// @vitest-environment jsdom
/** 图上的字不许压着字，也不许写到图外面去。名字特意起得很长、数特意给得很大。 */
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import type { Root } from 'react-dom/client'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { parseInk } from '../../src/model/lecture/ink.js'
import { layoutDiagram, textWidth } from '../../src/model/lecture/layout.js'
import type { Action, DiagramAction } from '../../src/model/lecture/types.js'
import { LecturePlayer } from '../../src/client/lecture/player.js'
import { Board } from '../../src/client/lecture/views/board.js'
import { areaOf, hits } from '../../src/client/lecture/views/plot-names.js'
import type { Anchor, Area } from '../../src/client/lecture/views/plot-names.js'
import { heldUnits } from '../../src/client/lecture/views/write.js'
import { setLocale } from '../../src/client/text.js'

const LONG = '物体从静止开始下滑的距离（单位：米）'

describe('字和字不打架', () => {
  let root: Root
  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
    Element.prototype.scrollTo = () => undefined
    window.matchMedia ??= (() => ({ matches: false })) as unknown as typeof window.matchMedia
    setLocale('zh')
    root = createRoot(document.body.appendChild(document.createElement('div')))
  })
  afterEach(() => { act(() => root.unmount()); document.body.innerHTML = '' })
  const show = (...acts: Action[]): void => {
    const player = new LecturePlayer()
    const steps = acts.map((one) => ({ say: '看图。', do: one }))
    player.load([{ v: 1, id: 's1', sessionId: 's', seq: 1, kind: 'lesson', title: '图', steps, createdAt: '2027-01-02T00:00:00.000Z' }], { segmentId: 's1', step: steps.length - 1 })
    act(() => { root.render(<Board player={player} view={player.getView()} onReply={async () => {}} />) })
  }
  /** 图里每一处字占的地方；刻度的字小，按小的算。 */
  const words = (): { text: string; area: Area; tick: boolean }[] => [...document.querySelectorAll('.dt2-wb-figure svg text')].filter((one) => one.textContent && !one.closest('.katex')).map((one) => {
    const tick = one.classList.contains('dt2-wb-tick'), text = one.textContent!, by = (name: string): number => Number(one.getAttribute(name))
    const box = areaOf(by('x'), by('y'), (one.getAttribute('text-anchor') as Anchor | null) ?? (one.classList.contains('dt2-wb-unit-label') || one.classList.contains('dt2-wb-area-label') ? 'middle' : 'start'), text)
    return { text, tick, area: tick ? { ...box, top: box.top + 4, bottom: box.bottom - 4, left: box.left + 1, right: box.right - 1 } : box }
  })
  const clashes = (): string[] => { const all = words(); return all.flatMap((one, i) => all.slice(i + 1).filter((other) => hits(one.area, [other.area])).map((other) => `${one.text} ✕ ${other.text}`)) }
  const outside = (): string[] => { const wide = Number(document.querySelector('.dt2-wb-figure svg')!.getAttribute('width')); return words().filter(({ area }) => area.left < -1 || area.right > wide + 1).map(({ text }) => text) }

  it('平面图：三四位数的刻度不切半个，也不和箭头的名字、面积压在一起', () => {
    show({ type: 'plane', id: 'p', vectors: [{ name: 'a', x: 88, y: -1700, as: 'point' }, { name: 'b', x: 352, y: -304, label: 'F / N' }] })
    expect(outside()).toEqual([])
    expect(clashes()).toEqual([])
  })
  it('平面图：左上角那张矩阵卡片底下不留半截刻度', () => {
    show({ type: 'plane', id: 'p', vectors: [{ name: 'a', x: -5, y: -6, label: '分力' }, { name: 'b', x: 4, y: -5 }] }, { type: 'transform', target: 'p', matrix: [1, 0, 0, 1.2], label: '变换' })
    expect(document.querySelector('.dt2-wb-badge')!.textContent).toContain('变换')
    expect(words().filter(({ tick, area }) => tick && area.left < 120 && area.top < 58)).toEqual([])
  })
  it('函数图：涂色那块的字不压点的名字，也不压另一条线的名字', () => {
    show({ type: 'plot', id: 'g', fn: 'sqrt(x)', xMin: -3, xMax: 3, label: LONG }, { type: 'curve', target: 'g', fn: 'sqrt(x)', label: '速度 v(t)' }, { type: 'point', target: 'g', x: 0, label: '中点' }, { type: 'area', target: 'g', from: -1.8, to: 2.4, label: LONG })
    expect(document.querySelector('.dt2-wb-area-label')!.textContent).toContain('物体')
    expect(clashes()).toEqual([])
    expect(outside()).toEqual([])
  })
  it('柱状图：右边留的地方装得下最长的那个数；太长的，数和单位分两行', () => {
    const room = (): number => Number(/--room:\s*min\((\d+)px/.exec(document.querySelector('.dt2-wb-bars')!.getAttribute('style') ?? '')?.[1])
    show({ type: 'bars', id: 'b', items: [{ label: '甲', value: 95071.67 }, { label: '乙', value: 737248.66 }], unit: 'mol·L⁻¹·s⁻¹' })
    expect([...document.querySelectorAll('.dt2-wb-bar-track > b')].at(-1)!.querySelectorAll('span')).toHaveLength(2)
    expect(room()).toBeGreaterThan(textWidth('mol·L⁻¹·s⁻¹', 16))
    act(() => root.unmount()); root = createRoot(document.body.appendChild(document.createElement('div')))
    show({ type: 'bars', id: 'b', items: [{ label: '甲', value: 3 }, { label: '乙', value: 5 }], unit: ' 分' })
    expect(room()).toBe(92)
    expect([...document.querySelectorAll('.dt2-wb-bar-track > b')].at(-1)!.querySelectorAll('span')).toHaveLength(0)
  })
  it('分子：名字再长也不压顶上的 δ−', () => {
    show({ type: 'molecule', id: 'm', formula: 'H2O', show: ['angle', 'pairs', 'charge'], label: LONG })
    const sign = document.querySelector('.dt2-wb-sign text')!
    expect(sign.textContent).toBe('δ−')
    expect(Number(sign.getAttribute('x'))).toBeGreaterThan(18 + textWidth(LONG, 16))
  })
})

it('流程图：弯线绕过一个方框时，线上的字不写在那个方框里', () => {
  const action: DiagramAction = { type: 'diagram', id: 'd', nodes: [
    { id: 'a', label: '乙酰辅酶 A', row: 0, col: 0 }, { id: 'b', label: '客户端', row: 1, col: 0 }, { id: 'c', label: 'pyruvate dehydrogenase', row: 2, col: 0 },
    { id: 'd', label: '一个名字特别长的节点', row: 0, col: 1 }, { id: 'e', label: '一个名字特别长的节点', row: 1, col: 4 },
  ], edges: [{ from: 'c', to: 'a', label: 'acetyl-CoA' }, { from: 'a', to: 'c' }] }
  for (const width of [330, 620, 980]) {
    const { nodes, edges } = layoutDiagram(action, width)
    for (const { label } of edges) if (label) {
      const half = Math.max(...label.lines.map((line) => textWidth(line, 12))) / 2
      const area: Area = { left: label.at.x - half, right: label.at.x + half, top: label.at.y - 10, bottom: label.at.y + (label.lines.length - 1) * 15 + 2 }
      expect(hits(area, nodes.map((box) => ({ left: box.x, right: box.x + box.w, top: box.y, bottom: box.y + box.h }))), `宽 ${width}`).toBe(0)
    }
  }
})

it('导师说的话里，很长的式子不和标点捆死，留着自己换行', () => {
  const held = (text: string): number => { const [block] = parseInk(text), box = document.createElement('div'); box.innerHTML = renderToStaticMarkup(<>{heldUnits(block!.units, 0)}</>); return box.querySelectorAll('.dt2-held').length }
  expect(held('算得 $I=2$，对。')).toBe(1)
  expect(held('得到 $a+b+c+d+e+f+g+h+i+j+k+l+m+n+o+p+q=0$，完了。')).toBe(0)
})
