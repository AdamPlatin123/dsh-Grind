// @vitest-environment jsdom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { LecturePlayer } from '../../src/client/lecture/player.js'
import { PlotCard } from '../../src/client/lecture/views/plot.js'
import { setLocale } from '../../src/client/text.js'
import { curvesFor } from '../../src/model/lecture/chalk/math-curves.js'
import { compileExpr } from '../../src/model/lecture/expr.js'
import { layoutPlot, slopeAt } from '../../src/model/lecture/layout.js'
import type { PlotAction } from '../../src/model/lecture/types.js'

const chalkSlope = (fn: string, x: number) => curvesFor({
  type: 'chalk', id: 'math', domain: 'math', parts: [
    { kind: 'curve', id: 'f', fn, xMin: -5, xMax: 5 },
    { kind: 'tangent', id: 't', f: 'f', x },
  ],
}, true).marks[0]?.slope

describe('普通图和现场数学共用有限双侧斜率', () => {
  it.each(['abs(x)', 'abs(x)+x', 'sqrt(x)', 'sqrt(abs(x))'])('%s 在原点不能只取平均', fn => {
    expect(() => chalkSlope(fn, 0)).toThrow(/two-sided tangent/)
    expect(slopeAt(compileExpr(fn), 0, 10)).toBeUndefined()
  })
  it('平移或缩放过的折点不要误认为水平，靠近折点的光滑点仍可读', () => {
    for (const fn of ['1000000000+abs(x)', '0.000001*abs(x)']) {
      expect(() => chalkSlope(fn, 0)).toThrow(/two-sided tangent/)
      expect(slopeAt(compileExpr(fn), 0)).toBeUndefined()
    }
    expect(slopeAt(compileExpr('abs(x-0.75)'), 0.75)).toBeUndefined()
    expect(slopeAt(compileExpr('abs(x-0.75)'), 0.7500001)).toBeCloseTo(1, 6)
  })
  it.each([['x^2', 0, 0], ['x^2', 2, 4], ['sin(x)', 0, 1], ['abs(x)^2', 0, 0],
    ['abs(x)+x', -1, 0], ['abs(x)+x', 1, 2]] as const)('%s 在 x=%s 的光滑切线保留', (fn, x, slope) => {
    expect(chalkSlope(fn, x)).toBeCloseTo(slope, 6)
    for (const span of [0.01, 10, 10000]) expect(slopeAt(compileExpr(fn), x, span)).toBeCloseTo(slope, 6)
  })
})

describe('PlotCard · 曲线、切线、圈问和读数', () => {
  let root: ReturnType<typeof createRoot>
  let serial = 0
  beforeEach(() => {
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
    setLocale('zh')
    root = createRoot(document.body.appendChild(document.createElement('div')))
  })
  afterEach(() => { act(() => root.unmount()); document.body.innerHTML = ''; setLocale('zh') })

  function show(fn: string, width: number, ...xs: number[]) {
    const action: PlotAction = { type: 'plot', fn, id: 'g', xMin: -5, xMax: 5, xLabel: 'x', yLabel: 'y' }
    const points = xs.map((x, i) => ({ beat: -1, action: { type: 'point' as const, target: 'g', name: 'p' + i, x, tangent: true } }))
    const item = { kind: 'plot' as const, at: 's1:0', action, points, beat: -1, curves: [], areas: [], planned: points.map(p => p.action) }
    const turn = { waiting: false, live: false, guess: undefined, now: false, decide: () => {} }
    act(() => root.render(<PlotCard key={++serial} player={new LecturePlayer()} item={item} width={width} turn={turn} />))
    const svg = document.querySelector('svg.dt2-wb-paper')!
    const plot = layoutPlot(action, width)
    Object.assign(svg, { getBoundingClientRect: () => ({ width: plot.width / 2, height: plot.height / 2, left: 40, top: 30 }) })
    const dot = svg.querySelector(`[data-dot="p${xs.length - 1}"]`)!
    const handle = dot.querySelector('[role=slider]')!
    Object.assign(handle, { setPointerCapture: () => {} })
    return {
      svg, dot, handle,
      drag: (type: string, x: number) => act(() => {
        handle.dispatchEvent(new MouseEvent(type, { bubbles: true, clientX: 40 + plot.toX(x) / 2, clientY: 80 }))
      }),
      key: (key: string) => act(() => { handle.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true })) }),
    }
  }
  function check(dot: Element, slope?: number) {
    const line = dot.querySelector('.dt2-wb-tangent')
    const spot = dot.querySelector('[data-spot="tangent"]')
    const read = document.querySelector('.dt2-wb-play b')
    expect(document.querySelector('.dt2-wb-curve')?.getAttribute('d')).toContain('L')
    expect(dot.querySelector('.dt2-wb-dot')).toBeTruthy()
    if (slope === undefined) {
      expect(line).toBeNull()
      expect(spot).toBeNull()
      expect(read).toBeNull()
      expect(document.querySelector('.dt2-wb-play')?.textContent).toMatch(/两侧|both sides/)
    } else {
      expect(line?.getAttribute('d')).toMatch(/^M[-.\d ]+L[-.\d ]+$/)
      expect(spot?.getAttribute('data-name')).toBe(`切线（斜率 ${slope}）`)
      expect(read?.textContent).toBe(`斜率 ${slope}`)
    }
  }
  it.each([390, 900])('宽 %i · 旧课原动作重放，尖点不报斜率，水平切线照常', width => {
    for (const fn of ['abs(x)', 'abs(x)+x', 'relu(x)', 'through(-5,5,0,0,5,5)', 'sqrt(x)']) check(show(fn, width, 0).dot)
    check(show('x^2', width, 0).dot, 0)
  })
  it.each([390, 900])('宽 %i · 抓住第二个点拖过尖点再恢复，另一个点不受影响', width => {
    const { svg, dot, drag, handle } = show('abs(x)+x', width, -2, -1)
    drag('pointerdown', -1)
    drag('pointermove', 0)
    expect(handle.getAttribute('aria-valuetext')).toBe('(0, 0)')
    check(dot)
    expect(svg.querySelectorAll('[data-spot="tangent"]')).toHaveLength(1)
    drag('pointermove', 1)
    drag('pointerup', 1)
    check(dot, 2)
    act(() => document.querySelector<HTMLButtonElement>('.dt2-wb-play button')!.click())
    check(dot, 0)
  })
  it('默认读老师最后点出的点，恢复原样也不借用另一个光滑点的斜率', () => {
    const { dot, key } = show('abs(x)+x', 390, -1, 0)
    check(dot)
    key('ArrowRight'); check(dot, 2)
    act(() => document.querySelector<HTMLButtonElement>('.dt2-wb-play button')!.click())
    check(dot)
  })
  it('键盘从尖点向两边走再回到尖点', () => {
    const { dot, key } = show('abs(x)', 390, 0)
    key('ArrowLeft'); check(dot, -1)
    key('ArrowRight'); check(dot)
    key('ArrowRight'); check(dot, 1)
    key('ArrowLeft'); check(dot)
  })
  it('英文用一句话说明为什么暂不画切线', () => {
    setLocale('en')
    check(show('abs(x)', 390, 0).dot)
  })
})
